package env

import (
	"testing"

	"github.com/stretchr/testify/require"
)

func TestLoadBase(t *testing.T) {
	t.Setenv("DATABASE_URL", "postgres://user:pass@localhost:5432/app?sslmode=disable")
	t.Setenv("JWT_SECRET", "0123456789abcdef0123456789abcdef")
	t.Setenv("VAPID_PUBLIC_KEY", "test-vapid-pub")
	t.Setenv("VAPID_PRIVATE_KEY", "test-vapid-priv")
	t.Setenv("VAPID_SUBSCRIBER_EMAIL", "mailto:ops@example.com")

	cfg, err := LoadBase(BaseConfigDefaults{
		AppName:            "demo",
		JWTIssuer:          "demo",
		CORSAllowedOrigins: "http://localhost:3000",
	})
	require.NoError(t, err)
	require.Equal(t, "demo", cfg.AppName)
	require.Equal(t, "demo", cfg.JWTIssuer)
	require.Equal(t, []string{"http://localhost:3000"}, cfg.CORSAllowedOrigins)
	require.Equal(t, "Asia/Jakarta", cfg.AppLocation.String())
}

func TestLoadManagementBase(t *testing.T) {
	t.Setenv("DATABASE_URL", "postgres://user:pass@localhost:5432/app?sslmode=disable")
	cfg, err := LoadManagementBase()
	require.NoError(t, err)
	require.Equal(t, "development", cfg.AppEnv)
	require.NotEmpty(t, cfg.DatabaseURL)
}
