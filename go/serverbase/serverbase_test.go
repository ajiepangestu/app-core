package serverbase

import (
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gofiber/fiber/v3"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func TestNewAppProbesAndNotFound(t *testing.T) {
	db, err := gorm.Open(
		postgres.New(postgres.Config{DSN: "host=localhost user=test dbname=test", PreferSimpleProtocol: true}),
		&gorm.Config{DryRun: true, DisableAutomaticPing: true},
	)
	if err != nil {
		t.Fatal(err)
	}

	logger := slog.New(slog.NewTextHandler(io.Discard, nil))
	app := NewApp(Options{
		AppName:            "test-app",
		AppEnv:             "test",
		CORSAllowedOrigins: []string{"http://localhost:3000"},
		Logger:             logger,
	})
	RegisterProbes(app, db, "test-app", "test")
	RegisterSwagger(app, "development", "Test API")
	RegisterDiagnostics(app, db, "test-app", "test")
	RegisterNotFound(app)

	for _, path := range []string{"/startupz", "/livez", "/api/schema/swagger-ui", "/api/schema/redoc", "/system/diagnostics"} {
		resp, err := app.Test(httptest.NewRequest(http.MethodGet, path, nil))
		if err != nil {
			t.Fatalf("%s failed: %v", path, err)
		}
		resp.Body.Close()
		if resp.StatusCode != http.StatusOK {
			t.Fatalf("%s status = %d, want 200", path, resp.StatusCode)
		}
	}

	prodApp := NewApp(Options{AppName: "prod", AppEnv: "production", CORSAllowedOrigins: []string{"http://localhost:3000"}, Logger: logger})
	RegisterDiagnostics(prodApp, db, "prod", "production")
	RegisterNotFound(prodApp)
	prodDiagResp, err := prodApp.Test(httptest.NewRequest(http.MethodGet, "/system/diagnostics", nil))
	if err != nil {
		t.Fatalf("prod diagnostics failed: %v", err)
	}
	prodDiagResp.Body.Close()
	if prodDiagResp.StatusCode != http.StatusNotFound {
		t.Fatalf("prod diagnostics without auth middleware = %d, want 404", prodDiagResp.StatusCode)
	}

	notFoundResp, err := app.Test(httptest.NewRequest(http.MethodGet, "/missing", nil))
	if err != nil {
		t.Fatalf("not-found request failed: %v", err)
	}
	notFoundResp.Body.Close()
	if notFoundResp.StatusCode != http.StatusNotFound {
		t.Fatalf("not-found status = %d, want 404", notFoundResp.StatusCode)
	}
}

func TestDefaultHelpers(t *testing.T) {
	if got := DurationOrDefault(0, 5*time.Second); got != 5*time.Second {
		t.Fatalf("DurationOrDefault(0) = %v, want 5s", got)
	}
	if got := DurationOrDefault(2*time.Second, 5*time.Second); got != 2*time.Second {
		t.Fatalf("DurationOrDefault(2s) = %v, want 2s", got)
	}
	if got := IntOrDefault(0, 10); got != 10 {
		t.Fatalf("IntOrDefault(0) = %d, want 10", got)
	}
	if got := IntOrDefault(4, 10); got != 4 {
		t.Fatalf("IntOrDefault(4) = %d, want 4", got)
	}
}

func TestTrustedProxySettings(t *testing.T) {
	enabled, header, cfg := TrustedProxySettings(nil)
	if enabled || header != "" || len(cfg.Proxies) != 0 {
		t.Fatalf("expected disabled proxy settings for empty list")
	}
	enabled, header, cfg = TrustedProxySettings([]string{"10.0.0.0/8"})
	if !enabled || header != fiber.HeaderXForwardedFor || len(cfg.Proxies) != 1 {
		t.Fatalf("unexpected proxy settings: enabled=%v header=%q proxies=%v", enabled, header, cfg.Proxies)
	}
}

func TestRegisterSwaggerDisabledInProductionAndRedirectsInDev(t *testing.T) {
	origins := []string{"http://localhost:3000"}
	prodApp := NewApp(Options{AppName: "prod", AppEnv: "production", CORSAllowedOrigins: origins, Logger: slog.New(slog.NewTextHandler(io.Discard, nil))})
	RegisterSwagger(prodApp, "production", "Prod API")
	RegisterNotFound(prodApp)
	resp, err := prodApp.Test(httptest.NewRequest(http.MethodGet, "/api/schema/swagger-ui", nil))
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	if resp.StatusCode != http.StatusNotFound {
		t.Fatalf("prod swagger status = %d, want 404", resp.StatusCode)
	}

	devApp := NewApp(Options{AppName: "dev", AppEnv: "development", CORSAllowedOrigins: origins, Logger: slog.New(slog.NewTextHandler(io.Discard, nil))})
	RegisterSwagger(devApp, "development", "")
	for _, path := range []string{"/swagger", "/docs"} {
		r, err := devApp.Test(httptest.NewRequest(http.MethodGet, path, nil))
		if err != nil {
			t.Fatal(err)
		}
		r.Body.Close()
		if r.StatusCode != http.StatusSeeOther || r.Header.Get("Location") != "/api/schema/swagger-ui" {
			t.Fatalf("%s status=%d location=%q", path, r.StatusCode, r.Header.Get("Location"))
		}
	}
}

func TestRegisterDiagnosticsWithMiddleware(t *testing.T) {
	db, err := gorm.Open(
		postgres.New(postgres.Config{DSN: "host=localhost user=test dbname=test", PreferSimpleProtocol: true}),
		&gorm.Config{DryRun: true, DisableAutomaticPing: true},
	)
	if err != nil {
		t.Fatal(err)
	}
	app := NewApp(Options{AppName: "mw", CORSAllowedOrigins: []string{"http://localhost:3000"}, Logger: slog.New(slog.NewTextHandler(io.Discard, nil))})
	called := false
	mw := func(c fiber.Ctx) error {
		called = true
		return c.Next()
	}
	RegisterDiagnostics(app, db, "mw", "test", mw)
	resp, err := app.Test(httptest.NewRequest(http.MethodGet, "/system/diagnostics", nil))
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	if !called || resp.StatusCode != http.StatusOK {
		t.Fatalf("called=%v status=%d", called, resp.StatusCode)
	}
}
