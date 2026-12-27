package middleware

import (
	"context"
	"errors"
	"time"

	"github.com/gofiber/fiber/v3"

	"github.com/ajiepangestu/app-core/go/problem"
)

// RequestDeadline installs the standard-library context used by services,
// repositories, and outbound clients. Fiber's native context does not expose a
// per-request cancellation signal, so application work must use c.Context().
func RequestDeadline(timeout time.Duration) fiber.Handler {
	return RequestDeadlineForRoutes(timeout, nil)
}

// RequestDeadlineForRoutes installs a per-request deadline context, allowing
// route-specific timeout overrides (for example longer-running assistant routes).
func RequestDeadlineForRoutes(defaultTimeout time.Duration, routeTimeout func(fiber.Ctx) time.Duration) fiber.Handler {
	return func(c fiber.Ctx) error {
		timeout := defaultTimeout
		if routeTimeout != nil {
			if override := routeTimeout(c); override > 0 {
				timeout = override
			}
		}
		ctx, cancel := context.WithTimeout(c.Context(), timeout)
		defer cancel()

		if reqID := c.Get(fiber.HeaderXRequestID); reqID != "" {
			ctx = context.WithValue(ctx, RequestIDContextKey, reqID)
		}
		c.SetContext(ctx)

		err := c.Next()
		switch {
		case errors.Is(ctx.Err(), context.DeadlineExceeded):
			return problem.New("http.request_timeout", "The request exceeded the application deadline.")
		case errors.Is(ctx.Err(), context.Canceled):
			return problem.New("http.request_canceled", "The request was canceled before completion.")
		default:
			return err
		}
	}
}
