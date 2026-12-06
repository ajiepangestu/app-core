package middleware

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gofiber/fiber/v3"

	"github.com/ajiepangestu/app-core/go/problem"
)

func TestRequestDeadlinePropagatesAndReturnsSafeTimeout(t *testing.T) {
	app := fiber.New(fiber.Config{ErrorHandler: problem.NewHandler(discardLogger())})
	app.Use(RequestDeadline(10 * time.Millisecond))
	app.Get("/", func(c fiber.Ctx) error {
		deadline, ok := c.Context().Deadline()
		if !ok || time.Until(deadline) > 20*time.Millisecond {
			t.Fatalf("application deadline was not propagated: %v, %v", deadline, ok)
		}
		<-c.Context().Done()
		return c.Context().Err()
	})

	response, err := app.Test(httptest.NewRequest(http.MethodGet, "/", nil), fiber.TestConfig{Timeout: time.Second})
	if err != nil {
		t.Fatal(err)
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusGatewayTimeout {
		t.Fatalf("status = %d, want %d", response.StatusCode, http.StatusGatewayTimeout)
	}
	var details problem.Details
	if err := json.NewDecoder(response.Body).Decode(&details); err != nil {
		t.Fatal(err)
	}
	if details.Code != "http.request_timeout" {
		t.Fatalf("code = %q, want http.request_timeout", details.Code)
	}
}

func TestRequestDeadlinePreservesParentCancellation(t *testing.T) {
	app := fiber.New(fiber.Config{ErrorHandler: problem.NewHandler(discardLogger())})
	app.Use(func(c fiber.Ctx) error {
		ctx, cancel := context.WithCancel(c.Context())
		cancel()
		c.SetContext(ctx)
		return c.Next()
	})
	app.Use(RequestDeadline(time.Second))
	app.Get("/", func(c fiber.Ctx) error {
		return c.Context().Err()
	})

	response, err := app.Test(httptest.NewRequest(http.MethodGet, "/", nil))
	if err != nil {
		t.Fatal(err)
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusRequestTimeout {
		t.Fatalf("status = %d, want %d", response.StatusCode, http.StatusRequestTimeout)
	}
}
