package serverbase

import (
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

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
