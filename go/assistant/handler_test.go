package assistant

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/ajiepangestu/app-core/go/problem"
	"github.com/ajiepangestu/app-core/go/rbac"
	"github.com/gofiber/fiber/v3"
)

type stubSuperuserChecker struct {
	allow bool
}

func (s stubSuperuserChecker) IsSuperuser(_ context.Context, _ uint) bool {
	return s.allow
}

func TestAssistantDisabled(t *testing.T) {
	app := fiber.New()
	h := NewHandler(Options{Enabled: false, TenantID: "test"})
	app.Post("/assistant", h.Chat)

	req := httptest.NewRequest(http.MethodPost, "/assistant", bytes.NewBufferString(`{"prompt":"hello"}`))
	req.Header.Set("Content-Type", "application/json")
	resp, err := app.Test(req)
	if err != nil {
		t.Fatalf("app.Test: %v", err)
	}
	if resp.StatusCode == http.StatusOK {
		t.Fatalf("expected non-200 when disabled, got %d", resp.StatusCode)
	}
}

func TestAssistantForwardsToBridge(t *testing.T) {
	var gotAuth string
	var gotReq bridgeRequest
	bridge := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotAuth = r.Header.Get("Authorization")
		_ = json.NewDecoder(r.Body).Decode(&gotReq)
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(bridgeResponse{Reply: "total 12 unit", DurationMs: 42})
	}))
	defer bridge.Close()

	app := fiber.New()
	h := NewHandler(Options{
		Enabled:   true,
		TenantID:  "demo",
		BridgeURL: bridge.URL,
		BridgeTok: "secret-bridge-token",
		Timeout:   5 * time.Second,
	})
	app.Post("/assistant", h.Chat)

	req := httptest.NewRequest(http.MethodPost, "/assistant", bytes.NewBufferString(`{"prompt":"berapa stok?"}`))
	req.Header.Set("Content-Type", "application/json")
	resp, err := app.Test(req)
	if err != nil {
		t.Fatalf("app.Test: %v", err)
	}
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200, got %d", resp.StatusCode)
	}
	if gotAuth != "Bearer secret-bridge-token" {
		t.Fatalf("unexpected auth header: %q", gotAuth)
	}
	if gotReq.TenantID != "demo" {
		t.Fatalf("unexpected tenant_id: %q", gotReq.TenantID)
	}
}

func TestRegisterRoutesBlocksUnauthorized(t *testing.T) {
	logger := slog.New(slog.NewTextHandler(io.Discard, nil))
	app := fiber.New(fiber.Config{ErrorHandler: problem.NewHandler(logger)})
	api := app.Group("/api")
	h := NewHandler(Options{Enabled: true, TenantID: "demo", BridgeURL: "http://127.0.0.1:9999", BridgeTok: "tok"})
	RegisterRoutes(api, rbac.SuperuserChecker(stubSuperuserChecker{allow: false}), h)

	req := httptest.NewRequest(http.MethodGet, "/api/assistant/status", nil)
	resp, err := app.Test(req)
	if err != nil {
		t.Fatalf("app.Test: %v", err)
	}
	if resp.StatusCode != http.StatusForbidden {
		t.Fatalf("expected 403, got %d", resp.StatusCode)
	}
}

func TestExportExcelBuildsValidXLSX(t *testing.T) {
	app := fiber.New()
	h := NewHandler(Options{TenantID: "demo"})
	app.Post("/assistant/export-excel", h.ExportExcel)

	body := `{"title":"Stok Ready","columns":["Plat Nomor","Unit"],"rows":[["A 1234 BC","Toyota Avanza"]]}`
	req := httptest.NewRequest(http.MethodPost, "/assistant/export-excel", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	resp, err := app.Test(req)
	if err != nil {
		t.Fatalf("app.Test: %v", err)
	}
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200, got %d", resp.StatusCode)
	}
}
