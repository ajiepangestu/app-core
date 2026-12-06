package middleware

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gofiber/fiber/v3"
	recoverer "github.com/gofiber/fiber/v3/middleware/recover"
	"github.com/gofiber/fiber/v3/middleware/requestid"

	"github.com/ajiepangestu/app-core/go/problem"
)

func TestRequestIDFromContextAndLimitInboundRequestID(t *testing.T) {
	if got := RequestIDFromContext(nil); got != "" {
		t.Fatalf("RequestIDFromContext(nil) = %q, want empty", got)
	}
	ctx := context.WithValue(context.Background(), RequestIDContextKey, "req_abc")
	if got := RequestIDFromContext(ctx); got != "req_abc" {
		t.Fatalf("RequestIDFromContext() = %q, want req_abc", got)
	}

	app := fiber.New()
	app.Use(LimitInboundRequestID)
	app.Get("/id", func(c fiber.Ctx) error {
		return c.SendString(c.Get(fiber.HeaderXRequestID))
	})

	reqValid := httptest.NewRequest(http.MethodGet, "/id", nil)
	reqValid.Header.Set(fiber.HeaderXRequestID, "short-id")
	respValid, err := app.Test(reqValid)
	if err != nil {
		t.Fatal(err)
	}
	if respValid.StatusCode != http.StatusOK {
		t.Fatalf("status = %d, want 200", respValid.StatusCode)
	}

	reqTooLong := httptest.NewRequest(http.MethodGet, "/id", nil)
	reqTooLong.Header.Set(fiber.HeaderXRequestID, strings.Repeat("x", MaxInboundRequestIDLength+1))
	respTooLong, err := app.Test(reqTooLong)
	if err != nil {
		t.Fatal(err)
	}
	if respTooLong.StatusCode != http.StatusOK {
		t.Fatalf("status = %d, want 200", respTooLong.StatusCode)
	}
}

func TestRecoveryAndRequestIDReturnSafeCorrelatedProblem(t *testing.T) {
	app := fiber.New(fiber.Config{ErrorHandler: problem.NewHandler(discardLogger())})
	app.Use(recoverer.New())
	app.Use(LimitInboundRequestID)
	app.Use(requestid.New())
	app.Get("/panic", func(fiber.Ctx) error {
		panic("sensitive panic detail")
	})

	request := httptest.NewRequest(http.MethodGet, "/panic", nil)
	request.Header.Set(fiber.HeaderXRequestID, strings.Repeat("x", MaxInboundRequestIDLength+1))
	response, err := app.Test(request)
	if err != nil {
		t.Fatal(err)
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusInternalServerError {
		t.Fatalf("status = %d, want %d", response.StatusCode, http.StatusInternalServerError)
	}
	responseRequestID := response.Header.Get(fiber.HeaderXRequestID)
	if responseRequestID == "" || len(responseRequestID) > MaxInboundRequestIDLength {
		t.Fatalf("replacement request ID = %q", responseRequestID)
	}
	var details problem.Details
	if err := json.NewDecoder(response.Body).Decode(&details); err != nil {
		t.Fatal(err)
	}
	if details.TraceID != responseRequestID {
		t.Fatalf("trace ID = %q, want response request ID %q", details.TraceID, responseRequestID)
	}
	if strings.Contains(details.Detail, "sensitive") {
		t.Fatalf("problem response leaked panic detail: %#v", details)
	}
}
