package middleware

import (
	"context"

	"github.com/gofiber/fiber/v3"
)

const MaxInboundRequestIDLength = 128

type requestIDKey struct{}

// RequestIDContextKey is the context key for the correlation request ID.
var RequestIDContextKey = requestIDKey{}

// RequestIDFromContext extracts the request ID stored in the standard context.
func RequestIDFromContext(ctx context.Context) string {
	if ctx == nil {
		return ""
	}
	if reqID, ok := ctx.Value(RequestIDContextKey).(string); ok {
		return reqID
	}
	return ""
}

// LimitInboundRequestID prevents an otherwise valid but attacker-controlled
// request ID from inflating every response and structured log entry. Fiber's
// requestid middleware generates a replacement after this header is cleared.
func LimitInboundRequestID(c fiber.Ctx) error {
	if len(c.Get(fiber.HeaderXRequestID)) > MaxInboundRequestIDLength {
		c.Request().Header.Del(fiber.HeaderXRequestID)
	}
	return c.Next()
}
