package middleware

import (
	"bytes"
	"io"
	"log/slog"
	"net/http/httptest"
	"testing"

	"github.com/gofiber/fiber/v3"

	"github.com/ajiepangestu/app-core/go/problem"
)

func discardLogger() *slog.Logger {
	return slog.New(slog.NewTextHandler(io.Discard, nil))
}

func TestEnforceRequestBodyLimit(t *testing.T) {
	app := fiber.New(fiber.Config{
		BodyLimit:    FiberHardBodyLimit,
		ErrorHandler: problem.NewHandler(slog.New(slog.NewTextHandler(io.Discard, nil))),
	})
	app.Use(EnforceRequestBodyLimit)
	app.Post("/api/example", func(c fiber.Ctx) error { return c.SendStatus(fiber.StatusNoContent) })
	app.Post("/api/uploads", func(c fiber.Ctx) error { return c.SendStatus(fiber.StatusNoContent) })

	ordinary := httptest.NewRequest("POST", "/api/example", bytes.NewReader(make([]byte, DefaultRequestBodyLimit+1)))
	ordinaryResponse, err := app.Test(ordinary)
	if err != nil {
		t.Fatalf("ordinary request failed: %v", err)
	}
	if ordinaryResponse.StatusCode != fiber.StatusRequestEntityTooLarge {
		t.Fatalf("ordinary oversized status = %d, want 413", ordinaryResponse.StatusCode)
	}

	upload := httptest.NewRequest("POST", "/api/uploads", bytes.NewReader(make([]byte, DefaultRequestBodyLimit+1)))
	uploadResponse, err := app.Test(upload)
	if err != nil {
		t.Fatalf("upload request failed: %v", err)
	}
	if uploadResponse.StatusCode != fiber.StatusNoContent {
		t.Fatalf("scoped upload status = %d, want 204", uploadResponse.StatusCode)
	}

	tooLargeUpload := httptest.NewRequest("POST", "/api/uploads", bytes.NewReader(make([]byte, UploadRequestBodyLimit+1)))
	tooLargeUploadResponse, err := app.Test(tooLargeUpload)
	if err != nil {
		t.Fatalf("oversized upload request failed: %v", err)
	}
	if tooLargeUploadResponse.StatusCode != fiber.StatusRequestEntityTooLarge {
		t.Fatalf("oversized upload status = %d, want 413", tooLargeUploadResponse.StatusCode)
	}

}

func TestPrivateNoStore(t *testing.T) {
	app := fiber.New()
	app.Use(PrivateNoStore)
	app.Get("/private", func(c fiber.Ctx) error { return c.SendString("private") })

	response, err := app.Test(httptest.NewRequest("GET", "/private", nil))
	if err != nil {
		t.Fatalf("private request failed: %v", err)
	}
	if got := response.Header.Get(fiber.HeaderCacheControl); got != "private, no-store" {
		t.Fatalf("Cache-Control = %q, want private, no-store", got)
	}
	if got := response.Header.Get("Pragma"); got != "no-cache" {
		t.Fatalf("Pragma = %q, want no-cache", got)
	}
}
