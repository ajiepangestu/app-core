package push

import (
	"context"
	"crypto/elliptic"
	"crypto/subtle"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"math/big"
	"net/http"
	"net/mail"
	"strings"
	"time"

	"github.com/SherClockHolmes/webpush-go"
	"github.com/jackc/pgx/v5/pgconn"
	"gorm.io/gorm"
)

type NotificationPayload struct {
	Title string                 `json:"title"`
	Body  string                 `json:"body"`
	Icon  string                 `json:"icon,omitempty"`
	URL   string                 `json:"url,omitempty"`
	Data  map[string]interface{} `json:"data,omitempty"`
}

type PushOutboxRecord struct {
	ID          uint       `gorm:"primaryKey"`
	Roles       string     `gorm:"column:roles;type:jsonb"`
	Title       string     `gorm:"column:title"`
	Body        string     `gorm:"column:body"`
	TargetURL   string     `gorm:"column:target_url"`
	DedupKey    *string    `gorm:"column:dedup_key"`
	Status      string     `gorm:"column:status"`
	RetryCount  int        `gorm:"column:retry_count"`
	MaxRetries  int        `gorm:"column:max_retries"`
	LastError   *string    `gorm:"column:last_error"`
	CreatedAt   time.Time  `gorm:"column:created_at"`
	ScheduledAt time.Time  `gorm:"column:scheduled_at"`
	ProcessedAt *time.Time `gorm:"column:processed_at"`
}

func (PushOutboxRecord) TableName() string { return "push_notification_outbox" }

type PushSubscriptionRecord struct {
	ID       uint   `gorm:"primaryKey"`
	UserID   uint   `gorm:"column:user_id"`
	Endpoint string `gorm:"column:endpoint"`
	Keys     string `gorm:"column:keys;type:jsonb"`
}

func (PushSubscriptionRecord) TableName() string { return "push_subscriptions" }

type Service struct {
	db              *gorm.DB
	vapidPublicKey  string
	vapidPrivateKey string
	subscriberEmail string
	httpClient      *http.Client
}

type Config struct {
	PublicKey       string
	PrivateKey      string
	SubscriberEmail string
}

func NewService(db *gorm.DB, cfg Config) (*Service, error) {
	publicKey, publicBytes, err := decodeVAPIDKey("VAPID_PUBLIC_KEY", cfg.PublicKey, 65)
	if err != nil {
		return nil, err
	}
	if x, _ := elliptic.Unmarshal(elliptic.P256(), publicBytes); x == nil {
		return nil, fmt.Errorf("VAPID_PUBLIC_KEY must be a valid P-256 public key")
	}
	privateKey, privateBytes, err := decodeVAPIDKey("VAPID_PRIVATE_KEY", cfg.PrivateKey, 32)
	if err != nil {
		return nil, err
	}
	privateScalar := new(big.Int).SetBytes(privateBytes)
	if privateScalar.Sign() <= 0 || privateScalar.Cmp(elliptic.P256().Params().N) >= 0 {
		return nil, fmt.Errorf("VAPID_PRIVATE_KEY must be a valid P-256 private key")
	}
	x, y := elliptic.P256().ScalarBaseMult(privateBytes)
	derivedPublicKey := elliptic.Marshal(elliptic.P256(), x, y)
	if subtle.ConstantTimeCompare(publicBytes, derivedPublicKey) != 1 {
		return nil, fmt.Errorf("VAPID_PUBLIC_KEY does not match VAPID_PRIVATE_KEY")
	}
	subscriber, err := validateSubscriber(cfg.SubscriberEmail)
	if err != nil {
		return nil, err
	}

	return &Service{
		db:              db,
		vapidPublicKey:  publicKey,
		vapidPrivateKey: privateKey,
		subscriberEmail: subscriber,
		httpClient:      &http.Client{Timeout: 10 * time.Second},
	}, nil
}

func decodeVAPIDKey(name, value string, expectedBytes int) (string, []byte, error) {
	value = strings.TrimSpace(value)
	decoded, err := base64.RawURLEncoding.DecodeString(value)
	if err != nil || len(decoded) != expectedBytes {
		return "", nil, fmt.Errorf("%s must be a valid unpadded URL-safe base64 key", name)
	}
	return value, decoded, nil
}

func validateSubscriber(value string) (string, error) {
	value = strings.TrimSpace(value)
	if len(value) >= 7 && strings.EqualFold(value[:7], "mailto:") {
		value = strings.TrimSpace(value[7:])
	}
	address, err := mail.ParseAddress(value)
	if err != nil || address.Address != value {
		return "", fmt.Errorf("VAPID_SUBSCRIBER_EMAIL must contain a valid email address")
	}
	return value, nil
}

// EnqueueNotification transactionally persists a push notification intent into the outbox.
func (s *Service) EnqueueNotification(tx *gorm.DB, roles []string, title, message, targetURL, dedupKey string) error {
	if tx == nil {
		tx = s.db
	}
	if tx == nil {
		return nil
	}

	rolesBytes, err := json.Marshal(roles)
	if err != nil {
		return fmt.Errorf("marshal roles for outbox: %w", err)
	}

	var dedup *string
	if strings.TrimSpace(dedupKey) != "" {
		trimmed := strings.TrimSpace(dedupKey)
		dedup = &trimmed
	}

	rec := PushOutboxRecord{
		Roles:       string(rolesBytes),
		Title:       title,
		Body:        message,
		TargetURL:   targetURL,
		DedupKey:    dedup,
		Status:      "pending",
		RetryCount:  0,
		MaxRetries:  5,
		CreatedAt:   time.Now(),
		ScheduledAt: time.Now(),
	}

	if err := tx.Create(&rec).Error; err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			slog.Warn("duplicate push notification intent skipped", "dedup_key", dedupKey)
			return nil
		}
		return fmt.Errorf("enqueue push notification outbox: %w", err)
	}
	return nil
}

// SendPushToRoles enqueues and dispatches push notifications.
func (s *Service) SendPushToRoles(ctx context.Context, roles []string, title, message, targetURL string) error {
	if err := s.EnqueueNotification(nil, roles, title, message, targetURL, ""); err != nil {
		return err
	}
	_, err := s.ProcessOutbox(ctx)
	return err
}

// StartWorker runs a lightweight background loop that periodically processes the push notification outbox.
// The returned stop function cancels the loop and blocks until it has fully exited, so callers can
// drain in-flight outbox work during graceful shutdown.
func (s *Service) StartWorker(ctx context.Context, pollInterval time.Duration) (stop func()) {
	if pollInterval <= 0 {
		pollInterval = 3 * time.Second
	}
	ctx, cancel := context.WithCancel(ctx)
	ticker := time.NewTicker(pollInterval)
	done := make(chan struct{})
	go func() {
		defer close(done)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				if _, err := s.ProcessOutbox(ctx); err != nil {
					slog.Error("push outbox processing error", "error", err)
				}
			}
		}
	}()
	return func() {
		cancel()
		<-done
	}
}

// ProcessOutbox processes pending or retryable failed outbox records.
func (s *Service) ProcessOutbox(ctx context.Context) (int, error) {
	if s.db == nil {
		return 0, nil
	}
	if ctx == nil {
		ctx = context.Background()
	}

	var pending []PushOutboxRecord
	err := s.db.WithContext(ctx).
		Where("status IN ? AND scheduled_at <= ?", []string{"pending", "failed"}, time.Now()).
		Where("retry_count < max_retries").
		Order("id ASC").
		Limit(50).
		Find(&pending).Error
	if err != nil {
		return 0, fmt.Errorf("find pending outbox records: %w", err)
	}

	if len(pending) == 0 {
		return 0, nil
	}

	processedCount := 0
	for _, rec := range pending {
		select {
		case <-ctx.Done():
			return processedCount, ctx.Err()
		default:
		}

		if err := s.db.WithContext(ctx).Model(&rec).Update("status", "processing").Error; err != nil {
			slog.Warn("push outbox status update failed", "outbox_id", rec.ID, "error", err)
		}

		var roles []string
		if err := json.Unmarshal([]byte(rec.Roles), &roles); err != nil {
			errStr := fmt.Sprintf("unmarshal roles: %v", err)
			now := time.Now()
			if err := s.db.WithContext(ctx).Model(&rec).Updates(map[string]interface{}{
				"status":       "failed",
				"retry_count":  rec.RetryCount + 1,
				"last_error":   errStr,
				"processed_at": &now,
			}).Error; err != nil {
				slog.Warn("push outbox failure recording failed", "outbox_id", rec.ID, "error", err)
			}
			continue
		}

		deliveryErr := s.dispatchNotification(ctx, roles, rec.Title, rec.Body, rec.TargetURL)
		now := time.Now()
		if deliveryErr != nil {
			errStr := deliveryErr.Error()
			newRetry := rec.RetryCount + 1
			backoff := time.Duration(1<<newRetry) * time.Minute
			if newRetry >= rec.MaxRetries {
				slog.Error("push notification outbox max retries reached", "outbox_id", rec.ID, "err", errStr)
			} else {
				slog.Warn("push notification delivery failed, scheduling retry", "outbox_id", rec.ID, "retry", newRetry, "err", errStr)
			}
			if err := s.db.WithContext(ctx).Model(&rec).Updates(map[string]interface{}{
				"status":       "failed",
				"retry_count":  newRetry,
				"last_error":   errStr,
				"scheduled_at": time.Now().Add(backoff),
			}).Error; err != nil {
				slog.Warn("push outbox retry scheduling failed", "outbox_id", rec.ID, "error", err)
			}
		} else {
			if err := s.db.WithContext(ctx).Model(&rec).Updates(map[string]interface{}{
				"status":       "delivered",
				"processed_at": &now,
				"last_error":   nil,
			}).Error; err != nil {
				slog.Warn("push outbox delivery recording failed", "outbox_id", rec.ID, "error", err)
			}
			processedCount++
		}
	}

	return processedCount, nil
}

func (s *Service) dispatchNotification(ctx context.Context, roles []string, title, message, targetURL string) error {
	if s.db == nil {
		return nil
	}
	var subs []PushSubscriptionRecord
	query := s.db.WithContext(ctx).Table("push_subscriptions ps").
		Select("ps.id, ps.user_id, ps.endpoint, ps.keys").
		Joins("JOIN users u ON u.id = ps.user_id").
		Where("u.is_active = ? AND (u.role IN ? OR u.is_superuser = ?)", true, roles, true)

	if err := query.Find(&subs).Error; err != nil {
		return fmt.Errorf("find push subscriptions for roles %v: %w", roles, err)
	}

	if len(subs) == 0 {
		return nil
	}

	slog.Info("dispatching outbox push notification", "roles", roles, "count", len(subs), "title", title)

	payloadData := NotificationPayload{
		Title: title,
		Body:  message,
		URL:   targetURL,
		Data: map[string]interface{}{
			"url": targetURL,
		},
	}
	payloadBytes, err := json.Marshal(payloadData)
	if err != nil {
		return fmt.Errorf("marshal notification payload: %w", err)
	}

	var firstErr error
	for _, subRecord := range subs {
		if err := s.SendToSubscriptionWithContext(ctx, subRecord, payloadBytes); err != nil {
			if firstErr == nil {
				firstErr = err
			}
		}
	}

	return firstErr
}

// SendToSubscription executes the WebPush HTTP request for a single subscription and cleans up dead subscriptions.
func (s *Service) SendToSubscription(subRecord PushSubscriptionRecord, payloadBytes []byte) error {
	return s.SendToSubscriptionWithContext(context.Background(), subRecord, payloadBytes)
}

func (s *Service) SendToSubscriptionWithContext(ctx context.Context, subRecord PushSubscriptionRecord, payloadBytes []byte) error {
	var keys struct {
		P256dh string `json:"p256dh"`
		Auth   string `json:"auth"`
	}
	if err := json.Unmarshal([]byte(subRecord.Keys), &keys); err != nil {
		return fmt.Errorf("unmarshal keys: %w", err)
	}

	sub := &webpush.Subscription{
		Endpoint: subRecord.Endpoint,
		Keys: webpush.Keys{
			P256dh: keys.P256dh,
			Auth:   keys.Auth,
		},
	}

	client := s.httpClient
	if client == nil {
		client = &http.Client{Timeout: 10 * time.Second}
	}

	resp, err := webpush.SendNotificationWithContext(ctx, payloadBytes, sub, &webpush.Options{
		Subscriber:      s.subscriberEmail,
		VAPIDPublicKey:  s.vapidPublicKey,
		VAPIDPrivateKey: s.vapidPrivateKey,
		TTL:             60,
		HTTPClient:      client,
	})
	if err != nil {
		slog.Warn("webpush send failed", "endpoint", subRecord.Endpoint, "err", err)
		return err
	}
	if resp != nil {
		defer resp.Body.Close()
		slog.Debug("webpush sent", "endpoint", subRecord.Endpoint, "status", resp.StatusCode)

		// Permanent subscription failure: 400, 401, 403, 404, 410 -> remove dead/invalid subscription so it does not fail the whole broadcast
		switch resp.StatusCode {
		case http.StatusBadRequest, http.StatusUnauthorized, http.StatusForbidden, http.StatusNotFound, http.StatusGone:
			bodyBytes, _ := io.ReadAll(io.LimitReader(resp.Body, 512))
			slog.Info("removing dead or invalid push subscription", "endpoint", subRecord.Endpoint, "statusCode", resp.StatusCode, "body", strings.TrimSpace(string(bodyBytes)))
			if s.db != nil {
				s.db.WithContext(ctx).Delete(&PushSubscriptionRecord{}, subRecord.ID)
			}
		default:
			if resp.StatusCode >= 200 && resp.StatusCode < 300 {
				if s.db != nil {
					_ = s.db.WithContext(ctx).Table("push_subscriptions").Where("id = ?", subRecord.ID).Update("last_active_at", time.Now()).Error
				}
			} else if resp.StatusCode >= 400 {
				bodyBytes, _ := io.ReadAll(io.LimitReader(resp.Body, 512))
				slog.Warn("webpush HTTP error", "endpoint", subRecord.Endpoint, "statusCode", resp.StatusCode, "body", strings.TrimSpace(string(bodyBytes)))
				return fmt.Errorf("webpush HTTP %d", resp.StatusCode)
			}
		}
	}
	return nil
}
