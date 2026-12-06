package problem

import (
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gofiber/fiber/v3"
)

func TestFromErrorRequiresRegisteredProblemCode(t *testing.T) {
	t.Parallel()

	known := fromError(New("query.invalid", "Invalid ID."))
	if known.Status != http.StatusBadRequest || known.Code != "query.invalid" {
		t.Fatalf("known problem = %#v", known)
	}

	unknown := fromError(New("unregistered.code", "Must not be exposed."))
	if unknown.Status != http.StatusInternalServerError || unknown.Code != "internal.error" {
		t.Fatalf("unknown problem = %#v", unknown)
	}
	if unknown.Detail == "Must not be exposed." {
		t.Fatal("unregistered problem detail was exposed")
	}

	if status := Status(New("auth.forbidden", "Access is denied.")); status != http.StatusForbidden {
		t.Fatalf("Status() = %d, want %d", status, http.StatusForbidden)
	}
}

func TestFromErrorMapsMalformedJSONToBadRequest(t *testing.T) {
	details := fromError(&json.SyntaxError{Offset: 3})
	if details.Status != http.StatusBadRequest || details.Code != "request.invalid_body" {
		t.Fatalf("malformed JSON problem = %#v", details)
	}
}

func TestFromErrorPreservesFieldViolations(t *testing.T) {
	details := fromError(New("user.email_exists", "Email is already in use.").
		WithField("#/email", "Email is already in use.", "unique"))

	if len(details.InvalidParams) != 1 || details.InvalidParams[0].Pointer != "#/email" {
		t.Fatalf("invalid_params = %#v", details.InvalidParams)
	}
}

func TestHandlerAlwaysWritesProblemJSON(t *testing.T) {
	logger := slog.New(slog.NewTextHandler(io.Discard, nil))
	app := fiber.New(fiber.Config{ErrorHandler: NewHandler(logger)})
	app.Get("/failure", func(fiber.Ctx) error {
		return fiber.NewError(http.StatusTeapot, "arbitrary transport message")
	})

	response, err := app.Test(httptest.NewRequest(http.MethodGet, "/failure", nil))
	if err != nil {
		t.Fatal(err)
	}
	defer response.Body.Close()
	if got := response.Header.Get("Content-Type"); got != "application/problem+json" {
		t.Fatalf("Content-Type = %q", got)
	}
	var details Details
	if err := json.NewDecoder(response.Body).Decode(&details); err != nil {
		t.Fatal(err)
	}
	if details.Status != http.StatusTeapot || details.Code != "http.error" || details.Detail != "I'm a teapot." {
		t.Fatalf("problem = %#v", details)
	}
}
