package env

import (
	"fmt"
	"net"
	"time"
	_ "time/tzdata"
)

// BaseConfig holds the shared platform infrastructure configuration across applications.
type BaseConfig struct {
	AppName              string
	AppEnv               string
	AppPort              string
	ApplicationTimeout   time.Duration
	HTTPReadTimeout      time.Duration
	HTTPWriteTimeout     time.Duration
	HTTPIdleTimeout      time.Duration
	TrustedProxies       []string
	LoginRateLimitWindow time.Duration
	LoginRateLimitIPMax  int
	LoginRateLimitIDMax  int
	MediaDir             string
	DatabaseURL          string
	JWTSecret            string
	JWTIssuer            string
	JWTAccessTTL         time.Duration
	JWTRefreshTTL        time.Duration
	VAPIDPublicKey       string
	VAPIDPrivateKey      string
	VAPIDSubscriberEmail string
	CORSAllowedOrigins   []string
	AppLocation          *time.Location
}

// BaseConfigDefaults supplies application-specific fallback values for LoadBase.
type BaseConfigDefaults struct {
	AppName            string
	JWTIssuer          string
	CORSAllowedOrigins string
}

// LoadBase loads and validates shared platform configuration from environment variables.
func LoadBase(defaults BaseConfigDefaults) (BaseConfig, error) {
	dbURL, err := Required("DATABASE_URL")
	if err != nil {
		return BaseConfig{}, err
	}
	jwtSecret, err := Required("JWT_SECRET")
	if err != nil {
		return BaseConfig{}, err
	}
	if len(jwtSecret) < 32 {
		return BaseConfig{}, fmt.Errorf("JWT_SECRET must contain at least 32 characters")
	}
	vapidPublicKey, err := Required("VAPID_PUBLIC_KEY")
	if err != nil {
		return BaseConfig{}, err
	}
	vapidPrivateKey, err := Required("VAPID_PRIVATE_KEY")
	if err != nil {
		return BaseConfig{}, err
	}
	vapidSubscriber, err := Required("VAPID_SUBSCRIBER_EMAIL")
	if err != nil {
		return BaseConfig{}, err
	}

	ttl, err := time.ParseDuration(Get("JWT_ACCESS_TTL", "15m"))
	if err != nil {
		return BaseConfig{}, fmt.Errorf("parse JWT_ACCESS_TTL: %w", err)
	}
	refreshTTL, err := time.ParseDuration(Get("JWT_REFRESH_TTL", "720h"))
	if err != nil {
		return BaseConfig{}, fmt.Errorf("parse JWT_REFRESH_TTL: %w", err)
	}
	applicationTimeout, err := PositiveDuration("APP_REQUEST_TIMEOUT", "25s")
	if err != nil {
		return BaseConfig{}, err
	}
	httpReadTimeout, err := PositiveDuration("HTTP_READ_TIMEOUT", "15s")
	if err != nil {
		return BaseConfig{}, err
	}
	httpWriteTimeout, err := PositiveDuration("HTTP_WRITE_TIMEOUT", "35s")
	if err != nil {
		return BaseConfig{}, err
	}
	httpIdleTimeout, err := PositiveDuration("HTTP_IDLE_TIMEOUT", "60s")
	if err != nil {
		return BaseConfig{}, err
	}
	if applicationTimeout >= httpWriteTimeout {
		return BaseConfig{}, fmt.Errorf("APP_REQUEST_TIMEOUT must be shorter than HTTP_WRITE_TIMEOUT")
	}
	loginRateLimitWindow, err := PositiveDuration("LOGIN_RATE_LIMIT_WINDOW", "1m")
	if err != nil {
		return BaseConfig{}, err
	}
	loginRateLimitIPMax, err := PositiveInt("LOGIN_RATE_LIMIT_IP_MAX", "10")
	if err != nil {
		return BaseConfig{}, err
	}
	loginRateLimitIDMax, err := PositiveInt("LOGIN_RATE_LIMIT_IDENTIFIER_MAX", "5")
	if err != nil {
		return BaseConfig{}, err
	}
	trustedProxies := SplitCSV(Get("TRUSTED_PROXIES", ""))
	for _, proxy := range trustedProxies {
		if net.ParseIP(proxy) == nil {
			if _, _, err := net.ParseCIDR(proxy); err != nil {
				return BaseConfig{}, fmt.Errorf("TRUSTED_PROXIES contains invalid IP or CIDR %q", proxy)
			}
		}
	}

	corsRaw := Get("CORS_ALLOWED_ORIGINS", defaults.CORSAllowedOrigins)
	origins := SplitCSV(corsRaw)
	if len(origins) == 0 {
		return BaseConfig{}, fmt.Errorf("CORS_ALLOWED_ORIGINS must contain at least one origin")
	}
	for _, origin := range origins {
		if origin == "*" {
			return BaseConfig{}, fmt.Errorf("CORS_ALLOWED_ORIGINS must list explicit origins when credentials are enabled")
		}
	}
	appLocation, err := time.LoadLocation(Get("APP_TIMEZONE", "Asia/Jakarta"))
	if err != nil {
		return BaseConfig{}, fmt.Errorf("parse APP_TIMEZONE: %w", err)
	}

	return BaseConfig{
		AppName:              Get("APP_NAME", defaults.AppName),
		AppEnv:               Get("APP_ENV", "development"),
		AppPort:              Get("APP_PORT", "3000"),
		ApplicationTimeout:   applicationTimeout,
		HTTPReadTimeout:      httpReadTimeout,
		HTTPWriteTimeout:     httpWriteTimeout,
		HTTPIdleTimeout:      httpIdleTimeout,
		TrustedProxies:       trustedProxies,
		LoginRateLimitWindow: loginRateLimitWindow,
		LoginRateLimitIPMax:  loginRateLimitIPMax,
		LoginRateLimitIDMax:  loginRateLimitIDMax,
		MediaDir:             Get("MEDIA_DIR", "./media"),
		DatabaseURL:          dbURL,
		JWTSecret:            jwtSecret,
		JWTIssuer:            Get("JWT_ISSUER", defaults.JWTIssuer),
		JWTAccessTTL:         ttl,
		JWTRefreshTTL:        refreshTTL,
		VAPIDPublicKey:       vapidPublicKey,
		VAPIDPrivateKey:      vapidPrivateKey,
		VAPIDSubscriberEmail: vapidSubscriber,
		CORSAllowedOrigins:   origins,
		AppLocation:          appLocation,
	}, nil
}

// LoadManagementBase loads minimal database and environment settings for CLI management commands.
func LoadManagementBase() (BaseConfig, error) {
	dbURL, err := Required("DATABASE_URL")
	if err != nil {
		return BaseConfig{}, err
	}
	return BaseConfig{
		AppEnv:      Get("APP_ENV", "development"),
		DatabaseURL: dbURL,
	}, nil
}
