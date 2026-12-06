package authjwt

import (
	"strings"

	"github.com/gofiber/fiber/v3"

	"github.com/ajiepangestu/app-core/go/problem"
)

func Middleware(manager *Manager) fiber.Handler {
	return func(c fiber.Ctx) error {
		rawToken := ""
		header := c.Get(fiber.HeaderAuthorization)
		parts := strings.SplitN(header, " ", 2)
		if len(parts) == 2 && strings.EqualFold(parts[0], "Bearer") && strings.TrimSpace(parts[1]) != "" {
			rawToken = strings.TrimSpace(parts[1])
		}

		if rawToken == "" {
			return problem.New("auth.invalid_token", "Access token is missing, invalid, or expired.")
		}

		claims, err := manager.Parse(rawToken)
		if err != nil {
			return problem.Wrap("auth.invalid_token", "Access token is missing, invalid, or expired.", err)
		}
		c.Locals("user_id", claims.UserID)
		c.Locals("user_role", claims.Role)
		return c.Next()
	}
}

func UserID(c fiber.Ctx) uint {
	value, _ := c.Locals("user_id").(uint)
	return value
}

// GetUserID is an alias for UserID.
func GetUserID(c fiber.Ctx) uint {
	return UserID(c)
}
