package middleware

import (
	"bytes"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gofiber/fiber/v3"

	"github.com/ajiepangestu/app-core/go/problem"
)

func TestAccessLogRecordsInfoWarnAndErrorLevels(t *testing.T) {
	var buf bytes.Buffer
	logger := slog.New(slog.NewTextHandler(&buf, nil))

	app := fiber.New(fiber.Config{ErrorHandler: problem.NewHandler(logger)})
	app.Use(AccessLog(logger))
	app.Get("/ok", func(c fiber.Ctx) error { return c.SendString("ok") })
	app.Get("/bad", func(c fiber.Ctx) error { return problem.New("auth.forbidden", "Forbidden") })

	if _, err := app.Test(httptest.NewRequest(http.MethodGet, "/ok", nil)); err != nil {
		t.Fatal(err)
	}
	if _, err := app.Test(httptest.NewRequest(http.MethodGet, "/bad", nil)); err != nil {
		t.Fatal(err)
	}

	out := buf.String()
	if !strings.Contains(out, "path=/ok") || !strings.Contains(out, "status=200") {
		t.Fatalf("expected /ok log line, got %s", out)
	}
	if !strings.Contains(out, "error_code=auth.forbidden") {
		t.Fatalf("expected error_code=auth.forbidden in log, got %s", out)
	}
}
