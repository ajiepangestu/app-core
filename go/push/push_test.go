package push

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/SherClockHolmes/webpush-go"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func validTestConfig(t *testing.T) Config {
	t.Helper()
	privateKey, publicKey, err := webpush.GenerateVAPIDKeys()
	if err != nil {
		t.Fatalf("GenerateVAPIDKeys() error = %v", err)
	}
	return Config{
		PublicKey:       publicKey,
		PrivateKey:      privateKey,
		SubscriberEmail: "test@example.com",
	}
}

func TestNewServiceAcceptsValidConfiguration(t *testing.T) {
	service, err := NewService(nil, validTestConfig(t))
	if err != nil {
		t.Fatalf("NewService() unexpected error: %v", err)
	}
	if service.vapidPublicKey == "" || service.vapidPrivateKey == "" {
		t.Fatal("NewService() returned empty VAPID credentials")
	}
}

func TestNewServiceRejectsInvalidConfiguration(t *testing.T) {
	tests := []struct {
		name       string
		mutate     func(*Config)
		wantErrKey string
	}{
		{
			name: "public key",
			mutate: func(cfg *Config) {
				cfg.PublicKey = ""
			},
			wantErrKey: "VAPID_PUBLIC_KEY",
		},
		{
			name: "private key",
			mutate: func(cfg *Config) {
				cfg.PrivateKey = "not-a-key"
			},
			wantErrKey: "VAPID_PRIVATE_KEY",
		},
		{
			name: "subscriber email",
			mutate: func(cfg *Config) {
				cfg.SubscriberEmail = "mailto:test@example.com"
			},
			wantErrKey: "VAPID_SUBSCRIBER_EMAIL",
		},
		{
			name: "mismatched key pair",
			mutate: func(cfg *Config) {
				_, publicKey, err := webpush.GenerateVAPIDKeys()
				if err != nil {
					t.Fatalf("GenerateVAPIDKeys() error = %v", err)
				}
				cfg.PublicKey = publicKey
			},
			wantErrKey: "does not match",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			cfg := validTestConfig(t)
			tt.mutate(&cfg)

			_, err := NewService(nil, cfg)
			if err == nil || !strings.Contains(err.Error(), tt.wantErrKey) {
				t.Fatalf("NewService() error = %v, want %s validation error", err, tt.wantErrKey)
			}
		})
	}
}

func setupTestDB(t *testing.T) *gorm.DB {
	t.Helper()
	databaseURL := os.Getenv("TEST_DATABASE_URL")
	if databaseURL == "" {
		t.Skip("TEST_DATABASE_URL is not configured")
	}
	db, err := gorm.Open(postgres.Open(databaseURL), &gorm.Config{})
	if err != nil {
		t.Fatalf("gorm.Open() error = %v", err)
	}
	_ = db.AutoMigrate(&PushOutboxRecord{}, &PushSubscriptionRecord{})
	return db
}

func TestEnqueueNotificationTransactionRollback(t *testing.T) {
	db := setupTestDB(t)

	dedupKey := fmt.Sprintf("test-rollback-%d", time.Now().UnixNano())
	defer db.Where("dedup_key = ?", dedupKey).Delete(&PushOutboxRecord{})

	service, err := NewService(db, validTestConfig(t))
	if err != nil {
		t.Fatalf("NewService() error = %v", err)
	}

	tx := db.Begin()
	err = service.EnqueueNotification(tx, []string{"admin"}, "Test Rollback", "Body", "/test", dedupKey)
	if err != nil {
		tx.Rollback()
		t.Fatalf("EnqueueNotification() unexpected error = %v", err)
	}
	tx.Rollback()

	var count int64
	db.Model(&PushOutboxRecord{}).Where("dedup_key = ?", dedupKey).Count(&count)
	if count != 0 {
		t.Fatalf("outbox record count = %d, want 0 after transaction rollback", count)
	}
}

func TestEnqueueNotificationIdempotentDedupKey(t *testing.T) {
	db := setupTestDB(t)

	dedupKey := fmt.Sprintf("test-dedup-%d", time.Now().UnixNano())
	defer db.Where("dedup_key = ?", dedupKey).Delete(&PushOutboxRecord{})

	service, err := NewService(db, validTestConfig(t))
	if err != nil {
		t.Fatalf("NewService() error = %v", err)
	}

	err1 := service.EnqueueNotification(db, []string{"admin"}, "Test Title 1", "Body 1", "/test", dedupKey)
	if err1 != nil {
		t.Fatalf("EnqueueNotification() initial error = %v", err1)
	}

	err2 := service.EnqueueNotification(db, []string{"admin"}, "Test Title 2", "Body 2", "/test", dedupKey)
	if err2 != nil {
		t.Fatalf("EnqueueNotification() duplicate unexpected error = %v", err2)
	}

	var count int64
	db.Model(&PushOutboxRecord{}).Where("dedup_key = ?", dedupKey).Count(&count)
	if count != 1 {
		t.Fatalf("outbox record count = %d, want exactly 1 for dedup key", count)
	}
}

func TestDeadSubscriptionCleanup(t *testing.T) {
	db := setupTestDB(t)

	mockServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusGone)
	}))
	defer mockServer.Close()

	var userID uint
	if err := db.Table("users").Select("id").Take(&userID).Error; err != nil || userID == 0 {
		dummyUser := map[string]interface{}{
			"username":      fmt.Sprintf("push_test_user_%d", time.Now().UnixNano()),
			"email":         fmt.Sprintf("push_%d@example.com", time.Now().UnixNano()),
			"password_hash": "hash",
			"role":          "admin",
			"is_active":     true,
			"created_at":    time.Now(),
			"updated_at":    time.Now(),
		}
		if err := db.Table("users").Create(&dummyUser).Error; err == nil {
			_ = db.Table("users").Select("id").Where("username = ?", dummyUser["username"]).Take(&userID).Error
		}
	}

	_, subPubKey, err := webpush.GenerateVAPIDKeys()
	if err != nil {
		t.Fatalf("GenerateVAPIDKeys error = %v", err)
	}

	subRecord := PushSubscriptionRecord{
		UserID:   userID,
		Endpoint: mockServer.URL,
		Keys:     fmt.Sprintf(`{"p256dh":%q,"auth":"t6N3Z0s4uJ2h40c9q3A5aQ=="}`, subPubKey),
	}
	if err := db.Create(&subRecord).Error; err != nil {
		t.Fatalf("Create test subRecord error = %v", err)
	}
	defer db.Delete(&subRecord)

	service, err := NewService(db, validTestConfig(t))
	if err != nil {
		t.Fatalf("NewService() error = %v", err)
	}
	service.httpClient = mockServer.Client()

	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()

	_ = service.SendToSubscriptionWithContext(ctx, subRecord, []byte("{}"))

	var count int64
	db.Model(&PushSubscriptionRecord{}).Where("id = ?", subRecord.ID).Count(&count)
	if count != 0 {
		t.Fatalf("dead subscription count = %d, want 0 after HTTP 410 response", count)
	}
}
