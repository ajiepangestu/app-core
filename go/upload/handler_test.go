package upload

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"io"
	"log/slog"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/gofiber/fiber/v3"

	"github.com/ajiepangestu/app-core/go/problem"
)

func TestUploadFileValidatesContentAndUsesOpaqueFilename(t *testing.T) {
	mediaDir := t.TempDir()
	app := newUploadTestApp(mediaDir)
	png, err := base64.StdEncoding.DecodeString("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=")
	if err != nil {
		t.Fatalf("decode test PNG: %v", err)
	}
	request := multipartUploadRequest(t, "customer identity.png", png)

	response, err := app.Test(request)
	if err != nil {
		t.Fatalf("upload request failed: %v", err)
	}
	defer response.Body.Close()
	if response.StatusCode != fiber.StatusCreated {
		body, _ := io.ReadAll(response.Body)
		t.Fatalf("upload status = %d, want 201: %s", response.StatusCode, body)
	}
	var payload UploadResponse
	if err := json.NewDecoder(response.Body).Decode(&payload); err != nil {
		t.Fatalf("decode upload response: %v", err)
	}
	if filepath.Ext(payload.Filename) != ".png" || strings.Contains(payload.Filename, "customer") {
		t.Fatalf("upload filename is not opaque and canonical: %q", payload.Filename)
	}
	if _, err := os.Stat(filepath.Join(mediaDir, "uploads", payload.Filename)); err != nil {
		t.Fatalf("saved upload missing: %v", err)
	}
}

func TestUploadFileRejectsSpoofedExtension(t *testing.T) {
	app := newUploadTestApp(t.TempDir())
	request := multipartUploadRequest(t, "proof.jpg", []byte("this is not an image"))

	response, err := app.Test(request)
	if err != nil {
		t.Fatalf("upload request failed: %v", err)
	}
	defer response.Body.Close()
	if response.StatusCode != fiber.StatusUnsupportedMediaType {
		t.Fatalf("spoofed upload status = %d, want 415", response.StatusCode)
	}
}

func newUploadTestApp(mediaDir string) *fiber.App {
	app := fiber.New(fiber.Config{
		ErrorHandler: problem.NewHandler(slog.New(slog.NewTextHandler(io.Discard, nil))),
	})
	app.Post("/api/upload/", NewHandler(mediaDir).UploadFile)
	return app
}

func multipartUploadRequest(t *testing.T, filename string, contents []byte) *http.Request {
	t.Helper()
	var body bytes.Buffer
	writer := multipart.NewWriter(&body)
	part, err := writer.CreateFormFile("file", filename)
	if err != nil {
		t.Fatalf("create multipart file: %v", err)
	}
	if _, err := part.Write(contents); err != nil {
		t.Fatalf("write multipart file: %v", err)
	}
	if err := writer.Close(); err != nil {
		t.Fatalf("close multipart writer: %v", err)
	}
	request := httptest.NewRequest(http.MethodPost, "/api/upload/", &body)
	request.Header.Set(fiber.HeaderContentType, writer.FormDataContentType())
	return request
}
