package authjwt

import (
	"slices"
	"strings"

	"github.com/gofiber/fiber/v3"

	"github.com/ajiepangestu/app-core/go/problem"
)

func Role(c fiber.Ctx) string {
	value, _ := c.Locals("user_role").(string)
	return strings.ToLower(strings.TrimSpace(value))
}

// GetRole is an alias for Role.
func GetRole(c fiber.Ctx) string {
	return Role(c)
}

func RequireRoles(roles ...string) fiber.Handler {
	return func(c fiber.Ctx) error {
		if !slices.Contains(roles, Role(c)) {
			return problem.New("auth.forbidden", "You do not have permission to perform this action.")
		}
		return c.Next()
	}
}
