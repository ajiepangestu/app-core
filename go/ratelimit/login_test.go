package ratelimit

import (
	"context"
	"fmt"
	"os"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func TestLoginKeyDoesNotRetainRawIdentity(t *testing.T) {
	key := loginKey("identifier", " Person@Example.COM ")
	if len(key) != 64 || key == "person@example.com" {
		t.Fatalf("loginKey() = %q, want an opaque SHA-256 value", key)
	}
	if key != loginKey("identifier", "person@example.com") {
		t.Fatal("loginKey() did not normalize identifier casing and whitespace")
	}
}

func TestLoginLimiterRejectsNonPositiveWindow(t *testing.T) {
	limiter := NewLoginLimiter(nil, 0, 10, 5)
	if _, err := limiter.Allow(context.Background(), "127.0.0.1", "user@example.com"); err == nil {
		t.Fatal("expected error for zero rate-limit window")
	}
}

func TestLoginLimiterReturnsUnavailableOnDBError(t *testing.T) {
	db, err := gorm.Open(
		postgres.New(postgres.Config{DSN: "host=localhost user=test dbname=test", PreferSimpleProtocol: true}),
		&gorm.Config{DryRun: true, DisableAutomaticPing: true},
	)
	if err != nil {
		t.Fatal(err)
	}
	limiter := NewLoginLimiter(db, time.Minute, 10, 5)
	if _, err := limiter.Allow(context.Background(), "127.0.0.1", "user@example.com"); err == nil {
		t.Fatal("expected error when raw SQL query fails in dry-run mode")
	}
}

func TestLoginLimiterIsSharedAcrossInstances(t *testing.T) {
	databaseURL := os.Getenv("TEST_DATABASE_URL")
	if databaseURL == "" {
		t.Skip("TEST_DATABASE_URL is not configured")
	}
	dbOne, err := gorm.Open(postgres.Open(databaseURL), &gorm.Config{})
	if err != nil {
		t.Fatal(err)
	}
	dbTwo, err := gorm.Open(postgres.Open(databaseURL), &gorm.Config{})
	if err != nil {
		t.Fatal(err)
	}

	identifier := fmt.Sprintf("multi-instance-%d@example.com", time.Now().UnixNano())
	identifierHash := loginKey("identifier", identifier)
	defer dbOne.Exec("DELETE FROM auth_login_rate_limits WHERE key_hash = ?", identifierHash)

	limiters := []*LoginLimiter{
		NewLoginLimiter(dbOne, time.Minute, 100, 5),
		NewLoginLimiter(dbTwo, time.Minute, 100, 5),
	}
	var allowed atomic.Int32
	var wg sync.WaitGroup
	for index := range 8 {
		wg.Add(1)
		go func() {
			defer wg.Done()
			ip := fmt.Sprintf("198.51.100.%d", index+1)
			defer dbOne.Exec("DELETE FROM auth_login_rate_limits WHERE key_hash = ?", loginKey("ip", ip))
			retryAfter, err := limiters[index%len(limiters)].Allow(context.Background(), ip, identifier)
			if err != nil {
				t.Errorf("Allow() error = %v", err)
				return
			}
			if retryAfter == 0 {
				allowed.Add(1)
			}
		}()
	}
	wg.Wait()
	if got := allowed.Load(); got != 5 {
		t.Fatalf("allowed attempts = %d, want exactly 5 across two instances", got)
	}
}
