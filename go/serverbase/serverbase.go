package serverbase

import (
	"context"
	"errors"
	"fmt"
	"html"
	"log/slog"
	"net/http"
	"os/signal"
	"runtime"
	"strings"
	"syscall"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/cors"
	"github.com/gofiber/fiber/v3/middleware/helmet"
	recoverer "github.com/gofiber/fiber/v3/middleware/recover"
	"github.com/gofiber/fiber/v3/middleware/requestid"
	"gorm.io/gorm"

	platformmw "github.com/ajiepangestu/app-core/go/middleware"
	"github.com/ajiepangestu/app-core/go/problem"
)

// Options configures the shared Fiber HTTP server foundation.
type Options struct {
	AppName                   string
	AppEnv                    string
	BodyLimit                 int
	ReadTimeout               time.Duration
	WriteTimeout              time.Duration
	IdleTimeout               time.Duration
	ApplicationTimeout        time.Duration
	RouteDeadlineOverride     func(fiber.Ctx) time.Duration
	TrustedProxies            []string
	CORSAllowedOrigins        []string
	CrossOriginResourcePolicy string
	StructValidator           fiber.StructValidator
	Logger                    *slog.Logger
}

// TrustedProxySettings derives Fiber proxy-trust config from an allowlist of CIDRs/IPs.
func TrustedProxySettings(trustedProxies []string) (bool, string, fiber.TrustProxyConfig) {
	if len(trustedProxies) == 0 {
		return false, "", fiber.TrustProxyConfig{}
	}
	return true, fiber.HeaderXForwardedFor, fiber.TrustProxyConfig{
		Proxies: trustedProxies,
	}
}

// NewApp creates a Fiber app with standardized security, logging, CORS, timeout, and Problem Details handling.
func NewApp(opts Options) *fiber.App {
	logger := opts.Logger
	if logger == nil {
		logger = slog.Default()
	}

	bodyLimit := opts.BodyLimit
	if bodyLimit <= 0 {
		bodyLimit = platformmw.FiberHardBodyLimit
	}
	readTimeout := opts.ReadTimeout
	if readTimeout <= 0 {
		readTimeout = 15 * time.Second
	}
	writeTimeout := opts.WriteTimeout
	if writeTimeout <= 0 {
		writeTimeout = 35 * time.Second
	}
	idleTimeout := opts.IdleTimeout
	if idleTimeout <= 0 {
		idleTimeout = 60 * time.Second
	}
	appTimeout := opts.ApplicationTimeout
	if appTimeout <= 0 {
		appTimeout = 25 * time.Second
	}
	corp := strings.TrimSpace(opts.CrossOriginResourcePolicy)
	if corp == "" {
		corp = "cross-origin"
	}

	trustProxy, proxyHeader, trustProxyConfig := TrustedProxySettings(opts.TrustedProxies)
	app := fiber.New(fiber.Config{
		AppName:              opts.AppName,
		BodyLimit:            bodyLimit,
		ReadTimeout:          readTimeout,
		WriteTimeout:         writeTimeout,
		IdleTimeout:          idleTimeout,
		TrustProxy:           trustProxy,
		ProxyHeader:          proxyHeader,
		TrustProxyConfig:     trustProxyConfig,
		EnableIPValidation:   true,
		DisableFlashMessages: true,
		StructValidator:      opts.StructValidator,
		ErrorHandler:         problem.NewHandler(logger),
	})

	app.Use(recoverer.New(recoverer.Config{EnableStackTrace: false}))
	app.Use(platformmw.LimitInboundRequestID)
	app.Use(requestid.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins:     opts.CORSAllowedOrigins,
		AllowCredentials: true,
		AllowMethods:     []string{fiber.MethodGet, fiber.MethodPost, fiber.MethodPut, fiber.MethodPatch, fiber.MethodDelete, fiber.MethodOptions, fiber.MethodHead},
		AllowHeaders:     []string{fiber.HeaderAuthorization, fiber.HeaderContentType, fiber.HeaderXRequestID, "Accept", "Origin", "X-Requested-With"},
		ExposeHeaders:    []string{fiber.HeaderContentDisposition, fiber.HeaderContentLength},
	}))
	app.Use(helmet.New(helmet.Config{
		XSSProtection:             "0",
		ContentTypeNosniff:        "nosniff",
		XFrameOptions:             "DENY",
		ReferrerPolicy:            "strict-origin-when-cross-origin",
		CrossOriginOpenerPolicy:   "same-origin",
		CrossOriginResourcePolicy: corp,
	}))
	routeDeadline := opts.RouteDeadlineOverride
	if routeDeadline == nil {
		routeDeadline = func(c fiber.Ctx) time.Duration {
			if c.Path() == "/api/assistant" || strings.HasPrefix(c.Path(), "/api/assistant/") {
				return 80 * time.Second
			}
			return 0
		}
	}

	app.Use(platformmw.AccessLog(logger))
	app.Use(platformmw.RequestDeadlineForRoutes(appTimeout, routeDeadline))
	app.Use(platformmw.EnforceRequestBodyLimit)

	return app
}

// RegisterProbes attaches /startupz, /livez, /readyz, and /health endpoints.
func RegisterProbes(app *fiber.App, db *gorm.DB, appName, appEnv string) {
	app.Get("/startupz", func(c fiber.Ctx) error {
		return c.SendStatus(fiber.StatusOK)
	})
	app.Get("/livez", func(c fiber.Ctx) error {
		return c.SendStatus(fiber.StatusOK)
	})
	app.Get("/readyz", func(c fiber.Ctx) error {
		sqlDB, err := db.DB()
		if err != nil {
			return problem.Unavailable("database connection error")
		}
		ctx, cancel := context.WithTimeout(c.Context(), 2*time.Second)
		defer cancel()
		if err := sqlDB.PingContext(ctx); err != nil {
			return problem.Unavailable("database ping timeout or unreachable")
		}
		return c.SendStatus(fiber.StatusOK)
	})
	app.Get("/health", func(c fiber.Ctx) error {
		sqlDB, err := db.DB()
		if err != nil {
			return problem.Unavailable("database connection error")
		}
		ctx, cancel := context.WithTimeout(c.Context(), 2*time.Second)
		defer cancel()
		if err := sqlDB.PingContext(ctx); err != nil {
			return problem.Unavailable("database ping timeout or unreachable")
		}
		return c.JSON(fiber.Map{
			"status":   "ok",
			"database": "connected",
			"app":      appName,
			"env":      appEnv,
		})
	})
}

// RegisterSwagger attaches OpenAPI JSON, Swagger UI, and ReDoc routes when appEnv != "production".
func RegisterSwagger(app *fiber.App, appEnv, title string) {
	if strings.EqualFold(strings.TrimSpace(appEnv), "production") {
		return
	}
	escapedTitle := html.EscapeString(strings.TrimSpace(title))
	if escapedTitle == "" {
		escapedTitle = "API"
	}
	app.Get("/api/schema", func(c fiber.Ctx) error {
		c.Set(fiber.HeaderContentType, "application/json")
		return c.SendFile("./docs/swagger.json")
	})
	app.Get("/api/schema/swagger-ui", func(c fiber.Ctx) error {
		c.Set(fiber.HeaderContentType, "text/html")
		return c.SendString(fmt.Sprintf(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>%s - Swagger UI</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    SwaggerUIBundle({
      url: '/api/schema',
      dom_id: '#swagger-ui',
    });
  </script>
</body>
</html>`, escapedTitle))
	})
	app.Get("/api/schema/redoc", func(c fiber.Ctx) error {
		c.Set(fiber.HeaderContentType, "text/html")
		return c.SendString(fmt.Sprintf(`<!DOCTYPE html>
<html>
<head>
  <title>%s - ReDoc</title>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link href="https://fonts.googleapis.com/css?family=Montserrat:300,400,700|Roboto:300,400,700" rel="stylesheet">
  <style>body { margin: 0; padding: 0; }</style>
</head>
<body>
  <redoc spec-url='/api/schema'></redoc>
  <script src="https://cdn.redoc.ly/redoc/latest/bundles/redoc.standalone.js"></script>
</body>
</html>`, escapedTitle))
	})
	app.Get("/swagger", func(c fiber.Ctx) error {
		return c.Redirect().To("/api/schema/swagger-ui")
	})
	app.Get("/docs", func(c fiber.Ctx) error {
		return c.Redirect().To("/api/schema/swagger-ui")
	})
}

// RegisterDiagnostics attaches GET /system/diagnostics guarded by optional role/auth middlewares.
// In production, unauthenticated diagnostics (len(middlewares) == 0) are refused and not mounted.
func RegisterDiagnostics(router fiber.Router, db *gorm.DB, appName, appEnv string, middlewares ...fiber.Handler) {
	if len(middlewares) == 0 && strings.EqualFold(strings.TrimSpace(appEnv), "production") {
		return
	}
	diagHandler := func(c fiber.Ctx) error {
		sqlDB, err := db.DB()
		var dbStats map[string]any
		if err == nil {
			stats := sqlDB.Stats()
			dbStats = map[string]any{
				"open_connections": stats.OpenConnections,
				"in_use":           stats.InUse,
				"idle":             stats.Idle,
				"wait_count":       stats.WaitCount,
				"max_open":         stats.MaxOpenConnections,
			}
		}
		var m runtime.MemStats
		runtime.ReadMemStats(&m)
		return c.JSON(fiber.Map{
			"app_name":       appName,
			"app_env":        appEnv,
			"go_version":     runtime.Version(),
			"goroutines":     runtime.NumGoroutine(),
			"alloc_mb":       float64(m.Alloc) / 1024 / 1024,
			"total_alloc_mb": float64(m.TotalAlloc) / 1024 / 1024,
			"sys_mb":         float64(m.Sys) / 1024 / 1024,
			"num_gc":         m.NumGC,
			"database":       dbStats,
		})
	}
	if len(middlewares) == 0 {
		router.Get("/system/diagnostics", diagHandler)
		return
	}
	rest := make([]any, 0, len(middlewares))
	for _, mw := range middlewares[1:] {
		rest = append(rest, mw)
	}
	rest = append(rest, diagHandler)
	router.Get("/system/diagnostics", middlewares[0], rest...)
}

// RegisterNotFound attaches the standardized RFC 9457 404 catch-all handler.
func RegisterNotFound(app *fiber.App) {
	app.Use(func(c fiber.Ctx) error {
		return problem.New("http.route_not_found", "The requested route does not exist.")
	})
}

// ListenWithGracefulShutdown starts the Fiber server and shuts down cleanly on SIGINT/SIGTERM.
func ListenWithGracefulShutdown(app *fiber.App, port string, logger *slog.Logger, cleanup ...func()) error {
	if strings.TrimSpace(port) == "" {
		port = "3000"
	}
	if logger == nil {
		logger = slog.Default()
	}

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	errCh := make(chan error, 1)
	go func() {
		err := app.Listen(":"+port, fiber.ListenConfig{DisableStartupMessage: true})
		if err != nil && !errors.Is(err, http.ErrServerClosed) {
			errCh <- err
			return
		}
		errCh <- nil
	}()

	select {
	case err := <-errCh:
		return err
	case <-ctx.Done():
		logger.Info("shutting down HTTP server")
		for _, fn := range cleanup {
			if fn != nil {
				fn()
			}
		}
		if err := app.ShutdownWithTimeout(10 * time.Second); err != nil {
			return fmt.Errorf("graceful shutdown: %w", err)
		}
		return nil
	}
}

// DurationOrDefault returns value when positive, otherwise fallback.
func DurationOrDefault(value, fallback time.Duration) time.Duration {
	if value <= 0 {
		return fallback
	}
	return value
}

// IntOrDefault returns value when positive, otherwise fallback.
func IntOrDefault(value, fallback int) int {
	if value <= 0 {
		return fallback
	}
	return value
}
