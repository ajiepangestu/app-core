package middleware

import (
	"log/slog"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/requestid"

	"github.com/ajiepangestu/app-core/go/problem"
)

func AccessLog(logger *slog.Logger) fiber.Handler {
	return func(c fiber.Ctx) error {
		started := time.Now()
		err := c.Next()
		status := c.Response().StatusCode()
		if err != nil {
			status = problem.Status(err)
		}
		latency := time.Since(started)

		level := slog.LevelInfo
		if status >= 500 {
			level = slog.LevelError
		} else if status >= 400 {
			level = slog.LevelWarn
		}

		attrs := []any{
			"request_id", requestid.FromContext(c),
			"ip", c.IP(),
			"method", c.Method(),
			"path", c.Path(),
			"status", status,
			"latency_ms", latency.Milliseconds(),
			"user_agent", string(c.Request().Header.UserAgent()),
		}
		if status >= 400 && err != nil {
			if code := problem.Code(err); code != "" {
				attrs = append(attrs, "error_code", code)
			}
		}

		logger.Log(c.Context(), level, "http request", attrs...)
		return err
	}
}
