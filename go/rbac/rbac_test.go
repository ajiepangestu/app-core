package rbac

import (
	"context"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gofiber/fiber/v3"

	"github.com/ajiepangestu/app-core/go/problem"
)

const samplePolicyJSON = `{
  "defaultFallbackRole": "guest",
  "superuserBypass": false,
  "roles": {
    "owner": {
      "aliases": ["pemilik"],
      "permissions": {
        "stock_unit": ["view", "create", "edit", "delete"],
        "users": ["view", "menu"]
      }
    },
    "sales": {
      "aliases": ["penjualan"],
      "permissions": {
        "stock_unit": ["view"]
      }
    },
    "guest": {
      "aliases": [],
      "permissions": {}
    }
  }
}`

func TestLoadFromBytesAndResolveRole(t *testing.T) {
	policy, err := LoadFromBytes([]byte(samplePolicyJSON))
	if err != nil {
		t.Fatalf("LoadFromBytes() error = %v", err)
	}

	if got := policy.ResolveRole("Pemilik"); got != "owner" {
		t.Fatalf("ResolveRole(Pemilik) = %q, want owner", got)
	}
	if got := policy.ResolveRole("unknown-role"); got != "guest" {
		t.Fatalf("ResolveRole(unknown-role) = %q, want guest", got)
	}
	if got := policy.ResolveRole(""); got != "guest" {
		t.Fatalf("ResolveRole('') = %q, want guest", got)
	}
}

func TestHasPermissionAndSuperuserBypassRejected(t *testing.T) {
	policy, err := LoadFromBytes([]byte(samplePolicyJSON))
	if err != nil {
		t.Fatalf("LoadFromBytes() error = %v", err)
	}

	if !policy.HasPermission("pemilik", "stock_unit", "delete") {
		t.Fatal("expected owner alias 'pemilik' to have stock_unit:delete")
	}
	if policy.HasPermission("sales", "stock_unit", "delete") {
		t.Fatal("expected sales NOT to have stock_unit:delete")
	}
	if policy.HasPermission("unknown", "stock_unit", "view") {
		t.Fatal("expected unknown role to fall back to guest with zero permissions")
	}

	if _, err := NewPolicy(Config{SuperuserBypass: true}); err == nil {
		t.Fatal("expected NewPolicy with SuperuserBypass=true to return error")
	}
}

func TestRequirePermissionMiddleware(t *testing.T) {
	policy, err := LoadFromBytes([]byte(samplePolicyJSON))
	if err != nil {
		t.Fatalf("LoadFromBytes() error = %v", err)
	}

	logger := slog.New(slog.NewTextHandler(io.Discard, nil))
	app := fiber.New(fiber.Config{
		ErrorHandler: problem.NewHandler(logger),
	})
	app.Use(func(c fiber.Ctx) error {
		if roleHeader := c.Get("X-Test-Role"); roleHeader != "" {
			c.Locals("user_role", roleHeader)
		}
		return c.Next()
	})
	app.Get("/protected", RequirePermission(policy, "users", "menu"), func(c fiber.Ctx) error {
		return c.SendStatus(fiber.StatusOK)
	})

	reqAllowed := httptest.NewRequest(http.MethodGet, "/protected", nil)
	reqAllowed.Header.Set("X-Test-Role", "pemilik")
	respAllowed, err := app.Test(reqAllowed)
	if err != nil {
		t.Fatalf("allowed request failed: %v", err)
	}
	respAllowed.Body.Close()
	if respAllowed.StatusCode != http.StatusOK {
		t.Fatalf("allowed status = %d, want 200", respAllowed.StatusCode)
	}

	reqDenied := httptest.NewRequest(http.MethodGet, "/protected", nil)
	reqDenied.Header.Set("X-Test-Role", "sales")
	respDenied, err := app.Test(reqDenied)
	if err != nil {
		t.Fatalf("denied request failed: %v", err)
	}
	respDenied.Body.Close()
	if respDenied.StatusCode != http.StatusForbidden {
		t.Fatalf("denied status = %d, want 403", respDenied.StatusCode)
	}
}

func TestNormalizeRoleAndDefault(t *testing.T) {
	allowed := []string{"admin", "owner", "sales"}
	aliases := map[string]string{"administrator": "admin"}

	if got, ok := NormalizeRole("  Admin ", allowed, aliases); !ok || got != "admin" {
		t.Fatalf("NormalizeRole(Admin) = (%q, %v), want (admin, true)", got, ok)
	}
	if got, ok := NormalizeRole("administrator", allowed, aliases); !ok || got != "admin" {
		t.Fatalf("NormalizeRole(administrator) = (%q, %v), want (admin, true)", got, ok)
	}
	if got, ok := NormalizeRole("superuser", allowed, aliases); ok || got != "" {
		t.Fatalf("NormalizeRole(superuser) = (%q, %v), want ('', false)", got, ok)
	}
	if got, ok := NormalizeRoleOrDefault("   ", "sales", allowed, aliases); !ok || got != "sales" {
		t.Fatalf("NormalizeRoleOrDefault(empty) = (%q, %v), want (sales, true)", got, ok)
	}
	if got, ok := NormalizeRoleOrDefault("OWNER", "sales", allowed, aliases); !ok || got != "owner" {
		t.Fatalf("NormalizeRoleOrDefault(OWNER) = (%q, %v), want (owner, true)", got, ok)
	}
}

func TestRequireSuperuserAndCatalogSnapshot(t *testing.T) {
	policy, err := LoadFromBytes([]byte(samplePolicyJSON))
	if err != nil {
		t.Fatalf("LoadFromBytes() error = %v", err)
	}

	snap := policy.CatalogSnapshot()
	if snap.SuperuserBypass {
		t.Fatal("expected SuperuserBypass=false")
	}
	if len(snap.Roles) != 3 {
		t.Fatalf("len(Roles) = %d, want 3", len(snap.Roles))
	}
	if len(snap.Modules) != 2 {
		t.Fatalf("len(Modules) = %d, want 2", len(snap.Modules))
	}

	logger := slog.New(slog.NewTextHandler(io.Discard, nil))
	app := fiber.New(fiber.Config{ErrorHandler: problem.NewHandler(logger)})
	app.Use(func(c fiber.Ctx) error {
		if c.Get("X-Test-User") == "super" {
			c.Locals("user_id", uint(1))
		} else if c.Get("X-Test-User") == "regular" {
			c.Locals("user_id", uint(2))
		}
		return c.Next()
	})
	checker := SuperuserCheckerFunc(func(_ context.Context, userID uint) bool {
		return userID == 1
	})
	app.Get("/rbac/matrix", RequireSuperuser(checker), func(c fiber.Ctx) error {
		return c.JSON(policy.CatalogSnapshot())
	})

	reqAllowed := httptest.NewRequest(http.MethodGet, "/rbac/matrix", nil)
	reqAllowed.Header.Set("X-Test-User", "super")
	respAllowed, err := app.Test(reqAllowed)
	if err != nil {
		t.Fatalf("allowed request failed: %v", err)
	}
	respAllowed.Body.Close()
	if respAllowed.StatusCode != http.StatusOK {
		t.Fatalf("allowed status = %d, want 200", respAllowed.StatusCode)
	}

	reqDenied := httptest.NewRequest(http.MethodGet, "/rbac/matrix", nil)
	reqDenied.Header.Set("X-Test-User", "regular")
	respDenied, err := app.Test(reqDenied)
	if err != nil {
		t.Fatalf("denied request failed: %v", err)
	}
	respDenied.Body.Close()
	if respDenied.StatusCode != http.StatusForbidden {
		t.Fatalf("denied status = %d, want 403", respDenied.StatusCode)
	}
}

func TestScopesAndCatalogSnapshot(t *testing.T) {
	policy, err := NewPolicy(Config{
		DefaultFallbackRole: "guest",
		Roles: map[string]RoleConfig{
			"sales": {
				Permissions: map[string][]string{"sales": {"view", "create"}},
				Scopes:      map[string][]string{"sales": {"booked_own_only"}},
			},
			"owner": {
				Permissions: map[string][]string{"sales": {"view", "create"}},
			},
			"guest": {},
		},
	})
	if err != nil {
		t.Fatalf("NewPolicy() error = %v", err)
	}
	if !policy.HasScope("sales", "sales", "booked_own_only") {
		t.Fatal("expected sales to have sales.booked_own_only scope")
	}
	if policy.HasScope("owner", "sales", "booked_own_only") {
		t.Fatal("expected owner not to have sales.booked_own_only scope")
	}

	snap := policy.CatalogSnapshot()
	if len(snap.Modules) != 1 || len(snap.Modules[0].Scopes) != 1 || snap.Modules[0].Scopes[0] != "booked_own_only" {
		t.Fatalf("unexpected module scopes in snapshot: %+v", snap.Modules)
	}
}

func TestRolesWithPermission(t *testing.T) {
	policy, err := NewPolicy(Config{
		DefaultFallbackRole: "guest",
		Roles: map[string]RoleConfig{
			"admin":   {Permissions: map[string][]string{"assistant": {"view"}}},
			"manager": {Permissions: map[string][]string{"assistant": {"view"}}},
			"guest":   {Permissions: map[string][]string{"dashboard": {"view"}}},
		},
	})
	if err != nil {
		t.Fatalf("NewPolicy() error = %v", err)
	}
	roles := policy.RolesWithPermission("assistant", "view")
	if len(roles) != 2 {
		t.Fatalf("expected 2 roles, got %v", roles)
	}
	if len((*Policy)(nil).RolesWithPermission("assistant", "view")) != 0 {
		t.Fatal("expected nil policy to return empty slice")
	}
}
