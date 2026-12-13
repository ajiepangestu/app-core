package main

import (
	"bytes"
	"context"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"syscall"
	"time"
)

type Config struct {
	ListenAddr      string
	Token           string
	AllowedTenants  map[string]struct{}
	AgyBin          string
	Effort          string
	SettingsDir     string
	MaxQueue        int
	Timeout         time.Duration
	MaxOutputBytes  int64
	MaxPromptBytes  int
}

func loadConfig() (Config, error) {
	token := strings.TrimSpace(os.Getenv("AGY_BRIDGE_TOKEN"))
	if len(token) < 16 {
		return Config{}, errors.New("AGY_BRIDGE_TOKEN must be set and at least 16 characters")
	}

	tenants := parseTenants(envOr("AGY_BRIDGE_ALLOWED_TENANTS", "kingmobilindo"))
	if len(tenants) == 0 {
		return Config{}, errors.New("AGY_BRIDGE_ALLOWED_TENANTS must contain at least one tenant")
	}

	maxQueue, err := envInt("AGY_BRIDGE_MAX_QUEUE", 5, 1, 50)
	if err != nil {
		return Config{}, err
	}
	timeout, err := envDuration("AGY_BRIDGE_TIMEOUT", 60*time.Second, 5*time.Second, 5*time.Minute)
	if err != nil {
		return Config{}, err
	}
	maxOutput, err := envInt("AGY_BRIDGE_MAX_OUTPUT_BYTES", 1<<20, 1024, 10<<20)
	if err != nil {
		return Config{}, err
	}
	maxPrompt, err := envInt("AGY_BRIDGE_MAX_PROMPT_BYTES", 8192, 64, 65536)
	if err != nil {
		return Config{}, err
	}

	return Config{
		ListenAddr:     envOr("AGY_BRIDGE_LISTEN", "127.0.0.1:8099"),
		Token:          token,
		AllowedTenants: tenants,
		AgyBin:         envOr("AGY_BRIDGE_BIN", "agy"),
		Effort:         strings.ToLower(strings.TrimSpace(os.Getenv("AGY_BRIDGE_EFFORT"))),
		SettingsDir:    strings.TrimSpace(os.Getenv("AGY_BRIDGE_SETTINGS_DIR")),
		MaxQueue:       maxQueue,
		Timeout:        timeout,
		MaxOutputBytes: int64(maxOutput),
		MaxPromptBytes: maxPrompt,
	}, nil
}

type ChatRequest struct {
	TenantID       string `json:"tenant_id"`
	UserID         uint   `json:"user_id"`
	Prompt         string `json:"prompt"`
	ConversationID string `json:"conversation_id,omitempty"`
}

type ChatResponse struct {
	Reply          string `json:"reply"`
	ConversationID string `json:"conversation_id,omitempty"`
	DurationMs     int64  `json:"duration_ms"`
}

type errorResponse struct {
	Error string `json:"error"`
}

type job struct {
	ctx  context.Context
	req  ChatRequest
	done chan jobResult
}

type jobResult struct {
	reply          string
	conversationID string
	durationMs     int64
	status         int
	errMsg         string
}

type Bridge struct {
	cfg    Config
	logger *slog.Logger
	queue  chan job
	busy   atomic.Bool
	wg     sync.WaitGroup
}

func NewBridge(cfg Config, logger *slog.Logger) *Bridge {
	return &Bridge{
		cfg:    cfg,
		logger: logger,
		queue:  make(chan job, cfg.MaxQueue),
	}
}

func (b *Bridge) StartWorker(ctx context.Context) {
	b.wg.Add(1)
	go func() {
		defer b.wg.Done()
		for {
			select {
			case <-ctx.Done():
				// Drain queued jobs with 503.
				for {
					select {
					case j := <-b.queue:
						j.done <- jobResult{status: http.StatusServiceUnavailable, errMsg: "bridge shutting down"}
					default:
						return
					}
				}
			case j := <-b.queue:
				b.busy.Store(true)
				res := b.execute(j.ctx, j.req)
				b.busy.Store(false)
				j.done <- res
			}
		}
	}()
}

func (b *Bridge) Wait() {
	b.wg.Wait()
}

func (b *Bridge) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", b.handleHealth)
	mux.HandleFunc("POST /v1/chat", b.handleChat)
	return mux
}

func (b *Bridge) handleHealth(w http.ResponseWriter, _ *http.Request) {
	_, err := exec.LookPath(b.cfg.AgyBin)
	writeJSON(w, http.StatusOK, map[string]any{
		"status":        "ok",
		"agy_available": err == nil,
		"busy":          b.busy.Load(),
		"queue_len":     len(b.queue),
		"queue_cap":     cap(b.queue),
	})
}

func (b *Bridge) handleChat(w http.ResponseWriter, r *http.Request) {
	if !b.authorized(r) {
		writeJSON(w, http.StatusUnauthorized, errorResponse{Error: "unauthorized"})
		return
	}

	// Limit request body size to avoid memory spikes.
	r.Body = http.MaxBytesReader(w, r.Body, int64(b.cfg.MaxPromptBytes)+4096)
	var req ChatRequest
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, errorResponse{Error: "invalid request body"})
		return
	}

	req.TenantID = strings.TrimSpace(strings.ToLower(req.TenantID))
	if _, ok := b.cfg.AllowedTenants[req.TenantID]; !ok {
		writeJSON(w, http.StatusForbidden, errorResponse{Error: "tenant not allowed"})
		return
	}
	req.Prompt = strings.TrimSpace(req.Prompt)
	if req.Prompt == "" {
		writeJSON(w, http.StatusBadRequest, errorResponse{Error: "prompt is required"})
		return
	}
	if len(req.Prompt) > b.cfg.MaxPromptBytes {
		writeJSON(w, http.StatusBadRequest, errorResponse{Error: "prompt exceeds maximum length"})
		return
	}
	req.ConversationID = strings.TrimSpace(req.ConversationID)
	if req.ConversationID != "" && !isValidConversationID(req.ConversationID) {
		writeJSON(w, http.StatusBadRequest, errorResponse{Error: "invalid conversation_id"})
		return
	}

	j := job{
		ctx:  r.Context(),
		req:  req,
		done: make(chan jobResult, 1),
	}

	select {
	case b.queue <- j:
	default:
		writeJSON(w, http.StatusTooManyRequests, errorResponse{Error: "bridge queue is full, please retry shortly"})
		return
	}

	select {
	case res := <-j.done:
		if res.status != http.StatusOK {
			writeJSON(w, res.status, errorResponse{Error: res.errMsg})
			return
		}
		writeJSON(w, http.StatusOK, ChatResponse{
			Reply:          res.reply,
			ConversationID: res.conversationID,
			DurationMs:     res.durationMs,
		})
	case <-r.Context().Done():
		writeJSON(w, http.StatusGatewayTimeout, errorResponse{Error: "request canceled or timed out"})
	}
}

func (b *Bridge) execute(parentCtx context.Context, req ChatRequest) jobResult {
	start := time.Now()
	ctx, cancel := context.WithTimeout(parentCtx, b.cfg.Timeout)
	defer cancel()

	// Never pass --dangerously-skip-permissions.
	// Always disable slash commands for untrusted user prompts.
	// Use stream-json via stdin so the prompt never appears in CLI args or triggers flag injection.
	args := []string{
		"--disable-slash-commands",
		"--input-format", "stream-json",
		"--output-format", "stream-json",
		"--print-timeout", b.cfg.Timeout.String(),
	}

	if b.cfg.Effort != "" {
		switch b.cfg.Effort {
		case "none", "low", "medium", "high", "xhigh", "max":
			args = append(args, "--effort", b.cfg.Effort)
		}
	}

	if req.ConversationID != "" {
		args = append(args, "--conversation", req.ConversationID)
	}

	if b.cfg.SettingsDir != "" {
		settingsPath := filepath.Join(b.cfg.SettingsDir, req.TenantID+".settings.json")
		if info, err := os.Stat(settingsPath); err == nil && !info.IsDir() {
			args = append(args, "--settings", settingsPath)
		}
	}

	ndjsonPayload, err := encodeStreamJSONPrompt(req.Prompt)
	if err != nil {
		return jobResult{status: http.StatusInternalServerError, durationMs: time.Since(start).Milliseconds(), errMsg: "failed to encode prompt"}
	}

	cmd := exec.CommandContext(ctx, b.cfg.AgyBin, args...)
	cmd.Stdin = bytes.NewReader(ndjsonPayload)
	cmd.Env = minimalEnv()
	// Place subprocess in its own process group so timeout kills MCP children too.
	cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
	cmd.Cancel = func() error {
		if cmd.Process == nil {
			return nil
		}
		return syscall.Kill(-cmd.Process.Pid, syscall.SIGKILL)
	}

	stdout := newLimitBuffer(b.cfg.MaxOutputBytes)
	stderr := newLimitBuffer(64 << 10)
	cmd.Stdout = stdout
	cmd.Stderr = stderr

	err = cmd.Run()
	durationMs := time.Since(start).Milliseconds()

	if errors.Is(ctx.Err(), context.DeadlineExceeded) {
		b.logger.Warn("agy timeout", "tenant", req.TenantID, "user_id", req.UserID, "duration_ms", durationMs)
		return jobResult{status: http.StatusGatewayTimeout, durationMs: durationMs, errMsg: "agy execution timed out"}
	}
	if err != nil {
		b.logger.Error("agy failed", "tenant", req.TenantID, "user_id", req.UserID, "duration_ms", durationMs, "err", err)
		return jobResult{status: http.StatusBadGateway, durationMs: durationMs, errMsg: "agy execution failed"}
	}

	reply, convID := extractResult(stdout.Bytes())
	if reply == "" {
		b.logger.Warn("agy empty output", "tenant", req.TenantID, "user_id", req.UserID, "duration_ms", durationMs)
		return jobResult{status: http.StatusBadGateway, durationMs: durationMs, errMsg: "empty response from agy"}
	}

	b.logger.Info("agy completed", "tenant", req.TenantID, "user_id", req.UserID, "duration_ms", durationMs, "reply_bytes", len(reply))
	return jobResult{
		reply:          reply,
		conversationID: convID,
		durationMs:     durationMs,
		status:         http.StatusOK,
	}
}

func (b *Bridge) authorized(r *http.Request) bool {
	auth := strings.TrimSpace(r.Header.Get("Authorization"))
	const prefix = "Bearer "
	if !strings.HasPrefix(auth, prefix) {
		return false
	}
	got := strings.TrimSpace(strings.TrimPrefix(auth, prefix))
	if len(got) != len(b.cfg.Token) {
		return false
	}
	return subtle.ConstantTimeCompare([]byte(got), []byte(b.cfg.Token)) == 1
}

// encodeStreamJSONPrompt wraps the user prompt into a single NDJSON message
// accepted by `agy --input-format stream-json`.
func encodeStreamJSONPrompt(prompt string) ([]byte, error) {
	msg := map[string]any{
		"event": "user",
		"message": map[string]any{
			"role": "user",
			"content": []map[string]string{
				{"type": "text", "text": prompt},
			},
		},
	}
	raw, err := json.Marshal(msg)
	if err != nil {
		return nil, err
	}
	return append(raw, '\n'), nil
}

func isValidConversationID(id string) bool {
	if len(id) == 0 || len(id) > 128 {
		return false
	}
	for _, r := range id {
		if !((r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') || r == '-' || r == '_') {
			return false
		}
	}
	return true
}

// extractReply keeps backwards compatibility for tests/callers needing only text.
func extractReply(raw []byte) string {
	reply, _ := extractResult(raw)
	return reply
}

// extractResult reads the assistant response and conversation_id from agy's
// stream-json NDJSON output, falling back to single-object JSON or plain text.
func extractResult(raw []byte) (string, string) {
	trimmed := bytes.TrimSpace(raw)
	if len(trimmed) == 0 {
		return "", ""
	}
	var lastResult string
	var convID string
	sawResultEvent := false
	for _, line := range bytes.Split(trimmed, []byte("\n")) {
		line = bytes.TrimSpace(line)
		if len(line) == 0 {
			continue
		}
		var ev struct {
			Event          string `json:"event"`
			ConversationID string `json:"conversation_id"`
			Result         struct {
				ConversationID string `json:"conversation_id"`
				Status         string `json:"status"`
				Response       string `json:"response"`
			} `json:"result"`
		}
		if err := json.Unmarshal(line, &ev); err == nil {
			if ev.ConversationID != "" {
				convID = strings.TrimSpace(ev.ConversationID)
			}
			if ev.Event == "result" {
				sawResultEvent = true
				if ev.Result.ConversationID != "" {
					convID = strings.TrimSpace(ev.Result.ConversationID)
				}
				if strings.TrimSpace(ev.Result.Response) != "" {
					lastResult = strings.TrimSpace(ev.Result.Response)
				}
			}
		}
	}
	if lastResult != "" || sawResultEvent {
		return lastResult, convID
	}
	var payload map[string]any
	if err := json.Unmarshal(trimmed, &payload); err == nil {
		if id, ok := payload["conversation_id"].(string); ok && convID == "" {
			convID = strings.TrimSpace(id)
		}
		for _, key := range []string{"result", "response", "text", "content", "message"} {
			if v, ok := payload[key].(string); ok && strings.TrimSpace(v) != "" {
				return strings.TrimSpace(v), convID
			}
		}
	}
	return string(trimmed), convID
}

func minimalEnv() []string {
	keys := []string{"PATH", "HOME", "USER", "LOGNAME", "LANG", "LC_ALL", "TMPDIR", "XDG_CONFIG_HOME", "XDG_DATA_HOME", "XDG_CACHE_HOME"}
	env := make([]string, 0, len(keys))
	for _, k := range keys {
		if v, ok := os.LookupEnv(k); ok {
			env = append(env, k+"="+v)
		}
	}
	return env
}

type limitBuffer struct {
	buf bytes.Buffer
	max int64
}

func newLimitBuffer(max int64) *limitBuffer {
	return &limitBuffer{max: max}
}

func (l *limitBuffer) Write(p []byte) (int, error) {
	rem := l.max - int64(l.buf.Len())
	if rem <= 0 {
		return len(p), nil
	}
	if int64(len(p)) > rem {
		l.buf.Write(p[:rem])
		return len(p), nil
	}
	return l.buf.Write(p)
}

func (l *limitBuffer) Bytes() []byte {
	return l.buf.Bytes()
}

func parseTenants(raw string) map[string]struct{} {
	out := make(map[string]struct{})
	for _, part := range strings.Split(raw, ",") {
		t := strings.TrimSpace(strings.ToLower(part))
		if t != "" {
			out[t] = struct{}{}
		}
	}
	return out
}

func envOr(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}

func envInt(key string, fallback, minVal, maxVal int) (int, error) {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback, nil
	}
	v, err := strconv.Atoi(raw)
	if err != nil || v < minVal || v > maxVal {
		return 0, fmt.Errorf("%s must be an integer between %d and %d", key, minVal, maxVal)
	}
	return v, nil
}

func envDuration(key string, fallback, minVal, maxVal time.Duration) (time.Duration, error) {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback, nil
	}
	v, err := time.ParseDuration(raw)
	if err != nil || v < minVal || v > maxVal {
		return 0, fmt.Errorf("%s must be a duration between %s and %s", key, minVal, maxVal)
	}
	return v, nil
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))
	cfg, err := loadConfig()
	if err != nil {
		logger.Error("invalid config", "err", err)
		os.Exit(1)
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	bridge := NewBridge(cfg, logger)
	bridge.StartWorker(ctx)

	srv := &http.Server{
		Addr:              cfg.ListenAddr,
		Handler:           bridge.Handler(),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      cfg.Timeout + 30*time.Second,
		IdleTimeout:       60 * time.Second,
	}

	go func() {
		logger.Info("agy-bridge listening", "addr", cfg.ListenAddr, "max_queue", cfg.MaxQueue, "timeout", cfg.Timeout.String())
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			logger.Error("http server error", "err", err)
			stop()
		}
	}()

	<-ctx.Done()
	logger.Info("shutting down agy-bridge")

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = srv.Shutdown(shutdownCtx)
	bridge.Wait()
	_ = io.Discard
}
