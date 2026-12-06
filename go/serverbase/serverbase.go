package serverbase

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/compress"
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
		bodyLimit = 25 * 1024 * 1024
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
		AppName:            opts.AppName,
		BodyLimit:          bodyLimit,
		ReadTimeout:        readTimeout,
		WriteTimeout:       writeTimeout,
		IdleTimeout:        idleTimeout,
		TrustProxy:         trustProxy,
		ProxyHeader:        proxyHeader,
		TrustProxyConfig:   trustProxyConfig,
		EnableIPValidation: true,
		StructValidator:    opts.StructValidator,
		ErrorHandler:       problem.NewHandler(logger),
	})

	app.Use(recoverer.New(recoverer.Config{EnableStackTrace: false}))
	app.Use(compress.New(compress.Config{Level: compress.LevelBestSpeed}))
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
	app.Use(platformmw.AccessLog(logger))
	app.Use(platformmw.RequestDeadline(appTimeout))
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
