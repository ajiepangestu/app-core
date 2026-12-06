package ratelimit

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"strings"
	"time"

	"gorm.io/gorm"

	"github.com/ajiepangestu/app-core/go/problem"
)

type LoginLimiter struct {
	db            *gorm.DB
	window        time.Duration
	ipMax         int
	identifierMax int
}

type attemptResult struct {
	KeyHash      string
	AttemptCount int
	ExpiresAt    time.Time
}

func NewLoginLimiter(db *gorm.DB, window time.Duration, ipMax, identifierMax int) *LoginLimiter {
	return &LoginLimiter{db: db, window: window, ipMax: ipMax, identifierMax: identifierMax}
}

// Allow atomically records both the client-IP and account-identifier dimensions.
// A positive retry duration means that the caller must reject the attempt.
func (l *LoginLimiter) Allow(ctx context.Context, clientIP, identifier string) (time.Duration, error) {
	ipHash := loginKey("ip", clientIP)
	identifierHash := loginKey("identifier", identifier)
	windowMilliseconds := l.window.Milliseconds()
	if windowMilliseconds < 1 {
		return 0, problem.Internal("apply login rate limit", fmt.Errorf("rate-limit window must be positive"))
	}

	var results []attemptResult
	err := l.db.WithContext(ctx).Raw(`
		WITH pruned AS (
			DELETE FROM auth_login_rate_limits
			WHERE expires_at < NOW() - (? * INTERVAL '1 millisecond')
		), attempted AS (
		INSERT INTO auth_login_rate_limits (
			key_hash, attempt_count, window_started_at, expires_at, updated_at
		)
		VALUES
			(?, 1, NOW(), NOW() + (? * INTERVAL '1 millisecond'), NOW()),
			(?, 1, NOW(), NOW() + (? * INTERVAL '1 millisecond'), NOW())
		ON CONFLICT (key_hash) DO UPDATE SET
			attempt_count = CASE
				WHEN auth_login_rate_limits.expires_at <= NOW() THEN 1
				ELSE auth_login_rate_limits.attempt_count + 1
			END,
			window_started_at = CASE
				WHEN auth_login_rate_limits.expires_at <= NOW() THEN NOW()
				ELSE auth_login_rate_limits.window_started_at
			END,
			expires_at = CASE
				WHEN auth_login_rate_limits.expires_at <= NOW()
					THEN NOW() + (? * INTERVAL '1 millisecond')
				ELSE auth_login_rate_limits.expires_at
			END,
			updated_at = NOW()
		RETURNING key_hash, attempt_count, expires_at
		)
		SELECT key_hash, attempt_count, expires_at FROM attempted
	`, windowMilliseconds, ipHash, windowMilliseconds, identifierHash, windowMilliseconds, windowMilliseconds).Scan(&results).Error
	if err != nil {
		return 0, problem.Wrap("database.unavailable", "Authentication rate limiting is temporarily unavailable.", err)
	}

	var retryAfter time.Duration
	for _, result := range results {
		limit := l.identifierMax
		if result.KeyHash == ipHash {
			limit = l.ipMax
		}
		if result.AttemptCount > limit {
			retry := time.Until(result.ExpiresAt)
			if retry < time.Second {
				retry = time.Second
			}
			if retry > retryAfter {
				retryAfter = retry
			}
		}
	}
	return retryAfter, nil
}

func loginKey(scope, value string) string {
	normalized := strings.ToLower(strings.TrimSpace(value))
	digest := sha256.Sum256([]byte(scope + "\x00" + normalized))
	return hex.EncodeToString(digest[:])
}
