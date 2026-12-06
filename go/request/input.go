package request

import (
	"bytes"
	"fmt"
	"strconv"

	"github.com/gofiber/fiber/v3"

	"github.com/ajiepangestu/app-core/go/problem"
)

// Body parses and validates the request body using Fiber's configured binder and validator.
func Body(c fiber.Ctx, destination any) error {
	return c.Bind().Body(destination)
}

// ParamID parses a required positive uint ID from a route parameter.
func ParamID(c fiber.Ctx, name string) (uint, error) {
	return positiveUint(c.Params(name), "path parameter "+name)
}

// OptionalQueryID parses an optional positive uint ID from a query parameter.
// A missing parameter returns zero without an error.
func OptionalQueryID(c fiber.Ctx, name string) (uint, error) {
	raw := c.Query(name)
	if raw == "" {
		return 0, nil
	}
	return positiveUint(raw, "query parameter "+name)
}

// BindOptionalBody accepts an empty request body while still rejecting malformed
// non-empty bodies through Fiber's configured binder and validator.
func BindOptionalBody(c fiber.Ctx, destination any) error {
	if len(bytes.TrimSpace(c.Body())) == 0 {
		return nil
	}
	return c.Bind().Body(destination)
}

func positiveUint(raw string, field string) (uint, error) {
	value, err := strconv.ParseUint(raw, 10, 32)
	if err != nil || value == 0 {
		return 0, problem.New(
			"query.invalid",
			fmt.Sprintf("%s must be a positive integer.", field),
		)
	}
	return uint(value), nil
}
