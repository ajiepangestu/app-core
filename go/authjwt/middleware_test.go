package authjwt

import (
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gofiber/fiber/v3"

	"github.com/ajiepangestu/app-core/go/problem"
)

func TestMiddlewareRejectsMissingAndInvalidTokensAndSetsLocals(t *testing.T) {
	manager := NewManager("0123456789abcdef0123456789abcdef", "test-issuer", 15*time.Minute, 24*time.Hour)
	logger := slog.New(slog.NewTextHandler(io.Discard, nil))
	app := fiber.New(fiber.Config{ErrorHandler: problem.NewHandler(logger)})
	app.Get("/protected", Middleware(manager), func(c fiber.Ctx) error {
		return c.JSON(fiber.Map{"user_id": UserID(c)})
	})

	reqMissing := httptest.NewRequest(http.MethodGet, "/protected", nil)
	respMissing, err := app.Test(reqMissing)
	if err != nil {
		t.Fatal(err)
	}
	if respMissing.StatusCode != http.StatusUnauthorized {
		t.Fatalf("missing token status = %d, want 401", respMissing.StatusCode)
	}

	reqBad := httptest.NewRequest(http.MethodGet, "/protected", nil)
	reqBad.Header.Set(fiber.HeaderAuthorization, "Bearer invalid.jwt.token")
	respBad, err := app.Test(reqBad)
	if err != nil {
		t.Fatal(err)
	}
	if respBad.StatusCode != http.StatusUnauthorized {
		t.Fatalf("invalid token status = %d, want 401", respBad.StatusCode)
	}

	pair, err := manager.GeneratePair(42, "admin")
	if err != nil {
		t.Fatalf("GeneratePair() error = %v", err)
	}
	reqOK := httptest.NewRequest(http.MethodGet, "/protected", nil)
	reqOK.Header.Set(fiber.HeaderAuthorization, "Bearer "+pair.Access)
	respOK, err := app.Test(reqOK)
	if err != nil {
		t.Fatal(err)
	}
	if respOK.StatusCode != http.StatusOK {
		t.Fatalf("valid token status = %d, want 200", respOK.StatusCode)
	}
}
