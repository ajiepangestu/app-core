package problem

import (
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/go-playground/validator/v10"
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

func TestRegisterCatalogAndCode(t *testing.T) {
	RegisterCatalog(map[string]Spec{
		"custom.test_code": {
			Type:   "https://example.com/problems/custom-test",
			Title:  "Custom Test",
			Status: http.StatusConflict,
		},
	})
	if got := Code(nil); got != "" {
		t.Fatalf("Code(nil) = %q, want empty", got)
	}
	err := New("custom.test_code", "Conflict occurred.")
	if got := Code(err); got != "custom.test_code" {
		t.Fatalf("Code() = %q, want custom.test_code", got)
	}
	if got := Status(err); got != http.StatusConflict {
		t.Fatalf("Status() = %d, want %d", got, http.StatusConflict)
	}
}

func TestFromErrorMapsValidationErrors(t *testing.T) {
	type payload struct {
		Name  string `validate:"required"`
		Email string `validate:"email"`
		Count int    `validate:"gt=0"`
		Score int    `validate:"gte=10"`
		Bio   string `validate:"min=5"`
		Tag   string `validate:"alpha"`
	}
	validate := validator.New()
	err := validate.Struct(payload{Email: "bad", Count: 0, Score: 5, Bio: "hi", Tag: "123"})
	details := fromError(err)
	if details.Status != http.StatusUnprocessableEntity || details.Code != "validation.failed" {
		t.Fatalf("validation problem = %#v", details)
	}
	if len(details.InvalidParams) != 6 {
		t.Fatalf("expected 6 violations, got %d: %#v", len(details.InvalidParams), details.InvalidParams)
	}
}

func TestHandlerSetsWWWAuthenticateAndHandlesInternalError(t *testing.T) {
	logger := slog.New(slog.NewTextHandler(io.Discard, nil))
	app := fiber.New(fiber.Config{ErrorHandler: NewHandler(logger)})
	app.Get("/unauth", func(fiber.Ctx) error {
		return New("auth.invalid_token", "Missing token.")
	})
	app.Get("/boom", func(fiber.Ctx) error {
		return errors.New("boom")
	})

	resp, err := app.Test(httptest.NewRequest(http.MethodGet, "/unauth", nil))
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	if resp.StatusCode != http.StatusUnauthorized || resp.Header.Get("WWW-Authenticate") == "" {
		t.Fatalf("unauth status=%d www-auth=%q", resp.StatusCode, resp.Header.Get("WWW-Authenticate"))
	}

	resp2, err := app.Test(httptest.NewRequest(http.MethodGet, "/boom", nil))
	if err != nil {
		t.Fatal(err)
	}
	resp2.Body.Close()
	if resp2.StatusCode != http.StatusInternalServerError {
		t.Fatalf("boom status=%d, want 500", resp2.StatusCode)
	}
}
