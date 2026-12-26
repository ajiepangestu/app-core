package assistant

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/ajiepangestu/app-core/go/authjwt"
	"github.com/ajiepangestu/app-core/go/excel"
	"github.com/ajiepangestu/app-core/go/problem"
	"github.com/ajiepangestu/app-core/go/rbac"
	"github.com/gofiber/fiber/v3"
	"gorm.io/gorm"
)

const (
	maxPromptLen    = 2000
	maxExcelColumns = 30
	maxExcelRows    = 2000
)

const DefaultPromptGuide = `Panduan jawaban (wajib diikuti):
- Jawab dalam Bahasa Indonesia yang ringkas, jelas, dan mudah dipahami non-teknis.
- Jangan tampilkan kode status teknis bahasa Inggris seperti (sold), (ready), atau (delivery_order); cukup tulis Bahasa Indonesia bersih (Terjual, Ready, Delivery Order).
- Jika pengguna meminta data dalam bentuk daftar/tabel atau export Excel, sajikan ringkasan singkat lalu sertakan tepat SATU blok data terstruktur:
` + "```excel-data" + `
{"title":"Judul Sheet","columns":["Kolom 1","Kolom 2"],"rows":[["Nilai 1","Nilai 2"]]}
` + "```" + `
  (Maksimal 2000 baris; jangan mencoba menulis file di server.)

Pertanyaan pengguna:
`

const defaultChartDataInstruction = `If the user asks for a chart, graph, or visualization (for any metric/data), include a short summary and exactly ONE fenced block:
` + "```chart-data" + `
{"type":"bar","title":"Chart Title","unit":"optional unit","labels":["A","B"],"series":[{"name":"Series","values":[10,20]}]}
` + "```" + `
Allowed "type": "bar", "line", "pie", "donut" (use single series for pie/donut). Max 50 labels, max 5 series. Do not output mermaid xychart-beta.`

func ensureChartInstruction(guide string) string {
	if strings.Contains(guide, "```chart-data") {
		return guide
	}
	return strings.TrimSpace(guide) + "\n\n" + defaultChartDataInstruction + "\n\n"
}

type Options struct {
	Enabled       bool
	TenantID      string
	BridgeURL     string
	BridgeTok     string
	Timeout       time.Duration
	Logger        *slog.Logger
	HTTPClient    *http.Client
	Repo          *Repository
	Checker       rbac.SuperuserChecker
	DailyQuota    int
	RatePerMin    int
	InputDisabled     bool
	PromptGuide       string
	PromptContextFunc func(ctx context.Context, userID uint) string
	AllowedRoles      []string
}

type Handler struct {
	opts Options
}

func NewHandler(opts Options) *Handler {
	if opts.Timeout <= 0 {
		opts.Timeout = 70 * time.Second
	}
	if opts.HTTPClient == nil {
		opts.HTTPClient = &http.Client{Timeout: opts.Timeout}
	}
	if opts.Logger == nil {
		opts.Logger = slog.Default()
	}
	if opts.DailyQuota <= 0 {
		opts.DailyQuota = 20
	}
	if opts.RatePerMin <= 0 {
		opts.RatePerMin = 3
	}
	if strings.TrimSpace(opts.PromptGuide) == "" {
		opts.PromptGuide = DefaultPromptGuide
	}
	if len(opts.AllowedRoles) == 0 {
		opts.AllowedRoles = []string{"admin"}
	} else {
		norm := make([]string, 0, len(opts.AllowedRoles))
		for _, r := range opts.AllowedRoles {
			if v := strings.ToLower(strings.TrimSpace(r)); v != "" {
				norm = append(norm, v)
			}
		}
		if len(norm) == 0 {
			norm = []string{"admin"}
		}
		opts.AllowedRoles = norm
	}
	return &Handler{opts: opts}
}

func RegisterRoutes(protected fiber.Router, checker rbac.SuperuserChecker, h *Handler) {
	group := protected.Group("/assistant", h.requireAccess(checker))
	group.Get("/status", h.Status)
	group.Get("/sessions", h.ListSessions)
	group.Post("/sessions", h.CreateSession)
	group.Get("/sessions/:id", h.GetSession)
	group.Delete("/sessions/:id", h.DeleteSession)
	group.Post("/export-excel", h.ExportExcel)
	group.Post("/", h.Chat)

	// Superuser-only session ownership management.
	group.Get("/users", rbac.RequireSuperuser(checker), h.ListUsers)
	group.Patch("/sessions/:id/owner", rbac.RequireSuperuser(checker), h.AssignOwner)
}

func (h *Handler) requireAccess(checker rbac.SuperuserChecker) fiber.Handler {
	return func(c fiber.Ctx) error {
		userID := authjwt.UserID(c)
		if userID == 0 {
			return problem.New("auth.forbidden", "Assistant access is restricted.")
		}
		if checker != nil && checker.IsSuperuser(c.Context(), userID) {
			return c.Next()
		}
		if h.opts.Repo != nil {
			if role, err := h.opts.Repo.UserRole(c.Context(), userID); err == nil {
				normRole := strings.ToLower(strings.TrimSpace(role))
				for _, allowed := range h.opts.AllowedRoles {
					if normRole == allowed {
						return c.Next()
					}
				}
			}
		}
		return problem.New("auth.forbidden", "Assistant access is limited to superuser and "+strings.Join(h.opts.AllowedRoles, "/")+".")
	}
}

func (h *Handler) isSuperuser(c fiber.Ctx) bool {
	if h.opts.Checker == nil {
		return false
	}
	return h.opts.Checker.IsSuperuser(c.Context(), authjwt.UserID(c))
}

func startOfToday(now time.Time) time.Time {
	return time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
}

type bridgeHealthResponse struct {
	Busy     bool `json:"busy"`
	QueueLen int  `json:"queue_len"`
	QueueCap int  `json:"queue_cap"`
}

func (h *Handler) fetchBridgeQueueStatus(ctx context.Context) bridgeHealthResponse {
	if h.opts.BridgeURL == "" {
		return bridgeHealthResponse{}
	}
	reqCtx, cancel := context.WithTimeout(ctx, 1500*time.Millisecond)
	defer cancel()
	req, err := http.NewRequestWithContext(reqCtx, http.MethodGet, h.opts.BridgeURL+"/healthz", nil)
	if err != nil {
		return bridgeHealthResponse{}
	}
	resp, err := h.opts.HTTPClient.Do(req)
	if err != nil {
		return bridgeHealthResponse{}
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return bridgeHealthResponse{}
	}
	var out bridgeHealthResponse
	if err := json.NewDecoder(io.LimitReader(resp.Body, 4096)).Decode(&out); err != nil {
		return bridgeHealthResponse{}
	}
	return out
}

func (h *Handler) Status(c fiber.Ctx) error {
	configured := h.opts.BridgeURL != "" && h.opts.BridgeTok != ""
	super := h.isSuperuser(c)
	var usedToday int64
	if !super && h.opts.Repo != nil {
		if n, err := h.opts.Repo.CountUserMessagesSince(c.Context(), authjwt.UserID(c), startOfToday(time.Now())); err == nil {
			usedToday = n
		}
	}
	var queue bridgeHealthResponse
	if h.opts.Enabled && configured {
		queue = h.fetchBridgeQueueStatus(c.Context())
	}
	return c.JSON(fiber.Map{
		"enabled":        h.opts.Enabled && configured,
		"unlimited":      super,
		"daily_quota":    h.opts.DailyQuota,
		"used_today":     usedToday,
		"input_disabled": !super && h.opts.InputDisabled,
		"busy":           queue.Busy,
		"queue_len":      queue.QueueLen,
		"queue_cap":      queue.QueueCap,
	})
}

func (h *Handler) ListUsers(c fiber.Ctx) error {
	if h.opts.Repo == nil {
		return c.JSON(fiber.Map{"users": []AssignableUser{}})
	}
	users, err := h.opts.Repo.ListUsers(c.Context())
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to load user list."})
	}
	return c.JSON(fiber.Map{"users": users})
}

type assignOwnerRequest struct {
	UserID uint `json:"user_id"`
}

func (h *Handler) AssignOwner(c fiber.Ctx) error {
	if h.opts.Repo == nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Session not found."})
	}
	id, err := strconv.ParseUint(c.Params("id"), 10, 64)
	if err != nil || id == 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid session ID."})
	}
	var req assignOwnerRequest
	if err := c.Bind().JSON(&req); err != nil || req.UserID == 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid target user."})
	}
	updated, err := h.opts.Repo.AssignSessionOwner(c.Context(), uint(id), req.UserID)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to reassign session owner."})
	}
	if !updated {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Session not found."})
	}
	return c.JSON(fiber.Map{"assigned": true, "user_id": req.UserID})
}

func (h *Handler) ListSessions(c fiber.Ctx) error {
	super := h.isSuperuser(c)
	if h.opts.Repo == nil {
		return c.JSON(fiber.Map{"sessions": []Session{}, "is_superuser": super})
	}
	includeAll := super && c.Query("scope", "all") != "mine"
	sessions, err := h.opts.Repo.ListSessions(c.Context(), authjwt.UserID(c), includeAll, 50)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to load session history."})
	}
	return c.JSON(fiber.Map{
		"sessions":     sessions,
		"is_superuser": super,
	})
}

func (h *Handler) CreateSession(c fiber.Ctx) error {
	if !h.isSuperuser(c) && h.opts.InputDisabled {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"error": "Chat input is disabled. Please contact the developer."})
	}
	if h.opts.Repo == nil {
		return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{"error": "Session storage is unavailable."})
	}
	session, err := h.opts.Repo.CreateSession(c.Context(), authjwt.UserID(c), "New Session")
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to create session."})
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"session": session})
}

func (h *Handler) GetSession(c fiber.Ctx) error {
	if h.opts.Repo == nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Session not found."})
	}
	id, err := strconv.ParseUint(c.Params("id"), 10, 64)
	if err != nil || id == 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid session ID."})
	}
	userID := authjwt.UserID(c)
	session, err := h.opts.Repo.GetSession(c.Context(), userID, uint(id), h.isSuperuser(c))
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Session not found."})
		}
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to load session."})
	}
	messages, err := h.opts.Repo.ListMessages(c.Context(), session.ID)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to load session messages."})
	}
	return c.JSON(fiber.Map{
		"session":  session,
		"messages": messages,
	})
}

func (h *Handler) DeleteSession(c fiber.Ctx) error {
	if !h.isSuperuser(c) && h.opts.InputDisabled {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"error": "Chat input is disabled. Please contact the developer."})
	}
	if h.opts.Repo == nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Session not found."})
	}
	id, err := strconv.ParseUint(c.Params("id"), 10, 64)
	if err != nil || id == 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid session ID."})
	}
	deleted, err := h.opts.Repo.DeleteSession(c.Context(), authjwt.UserID(c), uint(id), h.isSuperuser(c))
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to delete session."})
	}
	if !deleted {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Session not found."})
	}
	return c.JSON(fiber.Map{"deleted": true})
}

type exportExcelRequest struct {
	Title   string   `json:"title"`
	Columns []string `json:"columns"`
	Rows    [][]any  `json:"rows"`
}

func sanitizeSheetName(name string) string {
	clean := strings.TrimSpace(name)
	for _, bad := range []string{"\\", "/", "?", "*", "[", "]", ":"} {
		clean = strings.ReplaceAll(clean, bad, " ")
	}
	clean = strings.Join(strings.Fields(clean), " ")
	if clean == "" {
		return "Assistant Data"
	}
	runes := []rune(clean)
	if len(runes) > 31 {
		return string(runes[:31])
	}
	return clean
}

func sanitizeFilename(name string) string {
	var b strings.Builder
	for _, r := range strings.ToLower(strings.TrimSpace(name)) {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
		} else if r == ' ' || r == '-' || r == '_' {
			b.WriteByte('-')
		}
	}
	out := strings.Trim(b.String(), "-")
	if out == "" {
		return "assistant-data"
	}
	if len(out) > 48 {
		return out[:48]
	}
	return out
}

func (h *Handler) ExportExcel(c fiber.Ctx) error {
	var req exportExcelRequest
	if err := c.Bind().JSON(&req); err != nil {
		return problem.New("request.invalid", "Invalid Excel data format.")
	}
	if len(req.Columns) == 0 || len(req.Columns) > maxExcelColumns {
		return problem.New("validation.invalid", "Column count must be between 1 and 30.")
	}
	if len(req.Rows) > maxExcelRows {
		return problem.New("validation.invalid", "Row count exceeds the maximum limit of 2000.")
	}

	cols := make([]excel.Column, len(req.Columns))
	for i, header := range req.Columns {
		hText := strings.TrimSpace(header)
		if hText == "" {
			hText = "Column " + strconv.Itoa(i+1)
		}
		cols[i] = excel.Column{
			Header: hText,
			Kind:   excel.ColString,
			Width:  20,
		}
	}

	sheetName := sanitizeSheetName(req.Title)
	raw, err := excel.BuildWorkbook(sheetName, cols, req.Rows)
	if err != nil {
		h.opts.Logger.Error("assistant export excel failed", "err", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to generate Excel file."})
	}

	filename := sanitizeFilename(req.Title) + ".xlsx"
	c.Set("Content-Type", excel.XLSXContentType)
	c.Set("Content-Disposition", `attachment; filename="`+filename+`"`)
	return c.Send(raw)
}

type chatRequest struct {
	SessionID uint   `json:"session_id,omitempty"`
	Prompt    string `json:"prompt"`
}

type bridgeRequest struct {
	TenantID       string `json:"tenant_id"`
	UserID         uint   `json:"user_id"`
	Prompt         string `json:"prompt"`
	ConversationID string `json:"conversation_id,omitempty"`
}

type bridgeResponse struct {
	Reply          string `json:"reply"`
	ConversationID string `json:"conversation_id,omitempty"`
	DurationMs     int64  `json:"duration_ms"`
}

func sessionTitleFromPrompt(prompt string) string {
	clean := strings.Join(strings.Fields(prompt), " ")
	runes := []rune(clean)
	if len(runes) > 60 {
		return string(runes[:60]) + "…"
	}
	return clean
}

func (h *Handler) Chat(c fiber.Ctx) error {
	if !h.opts.Enabled || h.opts.BridgeURL == "" || h.opts.BridgeTok == "" {
		return problem.New("assistant.disabled", "Assistant chat is disabled.")
	}

	var req chatRequest
	if err := c.Bind().JSON(&req); err != nil {
		return problem.New("request.invalid", "Invalid request format.")
	}
	prompt := strings.TrimSpace(req.Prompt)
	if prompt == "" {
		return problem.New("validation.required", "Prompt cannot be empty.")
	}
	if len([]rune(prompt)) > maxPromptLen {
		return problem.New("validation.too_long", "Prompt exceeds the maximum length of 2000 characters.")
	}

	userID := authjwt.UserID(c)
	super := h.isSuperuser(c)
	if !super && h.opts.InputDisabled {
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"error": "Chat input is disabled. Please contact the developer."})
	}
	if !super && h.opts.Repo != nil {
		now := time.Now()
		if perMin, err := h.opts.Repo.CountUserMessagesSince(c.Context(), userID, now.Add(-time.Minute)); err == nil && perMin >= int64(h.opts.RatePerMin) {
			return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{"error": "Too many requests. Please wait a moment before sending again."})
		}
		if daily, err := h.opts.Repo.CountUserMessagesSince(c.Context(), userID, startOfToday(now)); err == nil && daily >= int64(h.opts.DailyQuota) {
			return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{"error": "Daily assistant quota exceeded. Please try again tomorrow."})
		}
	}
	var session Session
	if h.opts.Repo != nil {
		if req.SessionID > 0 {
			existing, err := h.opts.Repo.GetSession(c.Context(), userID, req.SessionID, super)
			if err != nil {
				if errors.Is(err, gorm.ErrRecordNotFound) {
					return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "Session not found."})
				}
				return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to load session."})
			}
			session = existing
			if session.Title == "New Session" || session.Title == "Sesi Baru" {
				newTitle := sessionTitleFromPrompt(prompt)
				if err := h.opts.Repo.UpdateTitleIfDefault(c.Context(), session.ID, newTitle); err == nil {
					session.Title = newTitle
				}
			}
		} else {
			created, err := h.opts.Repo.CreateSession(c.Context(), userID, sessionTitleFromPrompt(prompt))
			if err != nil {
				return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to create session."})
			}
			session = created
		}
		if err := h.opts.Repo.SaveUserMessage(c.Context(), session.ID, prompt); err != nil {
			h.opts.Logger.Warn("assistant save user message failed", "session_id", session.ID, "err", err)
		}
	}

	bridgePrompt := ensureChartInstruction(h.opts.PromptGuide) + prompt
	if h.opts.PromptContextFunc != nil {
		if note := strings.TrimSpace(h.opts.PromptContextFunc(c.Context(), userID)); note != "" {
			bridgePrompt = note + "\n\n" + bridgePrompt
		}
	}

	payload, err := json.Marshal(bridgeRequest{
		TenantID:       h.opts.TenantID,
		UserID:         userID,
		Prompt:         bridgePrompt,
		ConversationID: session.AgyConversationID,
	})
	if err != nil {
		return problem.New("server.error", "Failed to prepare request.")
	}

	ctx, cancel := context.WithTimeout(c.Context(), h.opts.Timeout)
	defer cancel()

	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, h.opts.BridgeURL+"/v1/chat", bytes.NewReader(payload))
	if err != nil {
		return problem.New("server.error", "Failed to contact chat bridge.")
	}
	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("Authorization", "Bearer "+h.opts.BridgeTok)

	start := time.Now()
	resp, err := h.opts.HTTPClient.Do(httpReq)
	durationMs := time.Since(start).Milliseconds()
	if err != nil {
		h.opts.Logger.Warn("assistant bridge error", "tenant", h.opts.TenantID, "user_id", userID, "duration_ms", durationMs, "err", err)
		return c.Status(fiber.StatusGatewayTimeout).JSON(fiber.Map{"error": "Assistant service is slow or unresponsive."})
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(io.LimitReader(resp.Body, 2<<20))
	if err != nil {
		return c.Status(fiber.StatusBadGateway).JSON(fiber.Map{"error": "Failed to read bridge response."})
	}

	h.opts.Logger.Info("assistant chat completed", "tenant", h.opts.TenantID, "user_id", userID, "session_id", session.ID, "status", resp.StatusCode, "duration_ms", durationMs)

	switch resp.StatusCode {
	case http.StatusOK:
		var out bridgeResponse
		if err := json.Unmarshal(body, &out); err != nil {
			return c.Status(fiber.StatusBadGateway).JSON(fiber.Map{"error": "Invalid bridge response."})
		}
		if h.opts.Repo != nil && session.ID > 0 {
			if saveErr := h.opts.Repo.SaveAssistantMessage(c.Context(), session.ID, out.Reply, out.ConversationID, out.DurationMs); saveErr != nil {
				h.opts.Logger.Warn("assistant save assistant message failed", "session_id", session.ID, "err", saveErr)
			}
		}
		return c.JSON(fiber.Map{
			"session_id":  session.ID,
			"title":       session.Title,
			"reply":       out.Reply,
			"duration_ms": out.DurationMs,
		})
	case http.StatusTooManyRequests:
		return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{"error": "Another question is currently processing. Please try again shortly."})
	case http.StatusGatewayTimeout:
		return c.Status(fiber.StatusGatewayTimeout).JSON(fiber.Map{"error": "Request timed out."})
	default:
		return c.Status(fiber.StatusBadGateway).JSON(fiber.Map{"error": "Assistant service encountered an error."})
	}
}
