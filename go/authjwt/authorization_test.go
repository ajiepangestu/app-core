package authjwt

import (
	"io"
	"log/slog"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gofiber/fiber/v3"

	"github.com/ajiepangestu/app-core/go/problem"
)

func testApp() *fiber.App {
	return fiber.New(fiber.Config{
		ErrorHandler: problem.NewHandler(slog.New(slog.NewTextHandler(io.Discard, nil))),
	})
}

func TestRequireRolesNormalizesRole(t *testing.T) {
	app := testApp()
	app.Use(func(c fiber.Ctx) error {
		c.Locals("user_role", " Manager ")
		return c.Next()
	})
	app.Get("/", RequireRoles("admin", "manager"), func(c fiber.Ctx) error {
		return c.SendStatus(fiber.StatusNoContent)
	})

	response, err := app.Test(httptest.NewRequest("GET", "/", nil))
	if err != nil {
		t.Fatalf("app.Test() unexpected error: %v", err)
	}
	if response.StatusCode != fiber.StatusNoContent {
		t.Fatalf("status = %d, want %d", response.StatusCode, fiber.StatusNoContent)
	}
}

func TestRequireRolesRejectsUnknownRole(t *testing.T) {
	app := testApp()
	app.Use(func(c fiber.Ctx) error {
		c.Locals("user_role", "operation")
		return c.Next()
	})
	app.Get("/", RequireRoles("admin", "owner", "manager", "sales"), func(c fiber.Ctx) error {
		return c.SendStatus(fiber.StatusNoContent)
	})

	response, err := app.Test(httptest.NewRequest("GET", "/", nil))
	if err != nil {
		t.Fatalf("app.Test() unexpected error: %v", err)
	}
	if response.StatusCode != fiber.StatusForbidden {
		t.Fatalf("status = %d, want %d", response.StatusCode, fiber.StatusForbidden)
	}
}

func TestMiddlewareAcceptsBearerHeaderOnly(t *testing.T) {
	manager := NewManager("test-secret", "test-issuer", time.Minute, 720*time.Hour)
	token, _, err := manager.Generate(42, "admin")
	if err != nil {
		t.Fatalf("Generate() unexpected error: %v", err)
	}

	app := testApp()
	app.Use(Middleware(manager))
	app.Get("/", func(c fiber.Ctx) error {
		return c.SendStatus(fiber.StatusNoContent)
	})

	queryOnly, err := app.Test(httptest.NewRequest("GET", "/?token="+token, nil))
	if err != nil {
		t.Fatalf("query-only request unexpected error: %v", err)
	}
	if queryOnly.StatusCode != fiber.StatusUnauthorized {
		t.Fatalf("query-only status = %d, want %d", queryOnly.StatusCode, fiber.StatusUnauthorized)
	}

	request := httptest.NewRequest("GET", "/", nil)
	request.Header.Set(fiber.HeaderAuthorization, "Bearer "+token)
	withHeader, err := app.Test(request)
	if err != nil {
		t.Fatalf("bearer request unexpected error: %v", err)
	}
	if withHeader.StatusCode != fiber.StatusNoContent {
		t.Fatalf("bearer status = %d, want %d", withHeader.StatusCode, fiber.StatusNoContent)
	}
}
