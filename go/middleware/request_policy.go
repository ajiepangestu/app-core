package middleware

import (
	"github.com/gofiber/fiber/v3"

	"github.com/ajiepangestu/app-core/go/problem"
	"github.com/ajiepangestu/app-core/go/upload"
)

const (
	DefaultRequestBodyLimit = 1 * 1024 * 1024
	UploadRequestBodyLimit  = 10 * 1024 * 1024
	FiberHardBodyLimit      = 12 * 1024 * 1024
)

// EnforceRequestBodyLimit applies the ordinary JSON/form limit while reserving
// the larger allowance exclusively for the canonical upload route.
func EnforceRequestBodyLimit(c fiber.Ctx) error {
	limit := DefaultRequestBodyLimit
	if c.Path() == upload.RoutePath {
		limit = UploadRequestBodyLimit
	}
	if len(c.Body()) > limit {
		return problem.New("http.body_too_large", "Request body exceeds the allowed size.")
	}
	return c.Next()
}

func PrivateNoStore(c fiber.Ctx) error {
	c.Set(fiber.HeaderCacheControl, "private, no-store")
	c.Set("Pragma", "no-cache")
	return c.Next()
}
