package assistant

import (
	"context"
	"time"

	"gorm.io/gorm"
)

type Session struct {
	ID                uint      `gorm:"primaryKey" json:"id"`
	UserID            uint      `gorm:"not null;index" json:"user_id"`
	UserCode          string    `gorm:"->;column:user_code" json:"user_code,omitempty"`
	Title             string    `gorm:"size:120;not null" json:"title"`
	AgyConversationID string    `gorm:"size:128;not null;default:''" json:"-"`
	CreatedAt         time.Time `json:"created_at"`
	UpdatedAt         time.Time `json:"updated_at"`
}

func (Session) TableName() string {
	return "sandbox_chat_sessions"
}

type Message struct {
	ID         uint      `gorm:"primaryKey" json:"id"`
	SessionID  uint      `gorm:"not null;index" json:"session_id"`
	Role       string    `gorm:"size:16;not null" json:"role"`
	Content    string    `gorm:"type:text;not null" json:"content"`
	DurationMs *int      `json:"duration_ms,omitempty"`
	CreatedAt  time.Time `json:"created_at"`
}

func (Message) TableName() string {
	return "sandbox_chat_messages"
}

type AssignableUser struct {
	ID        uint   `json:"id"`
	Code      string `json:"code"`
	FirstName string `json:"first_name"`
	LastName  string `json:"last_name"`
	Role      string `json:"role"`
}

type Repository struct {
	db             *gorm.DB
	userCodeColumn string
	hasSplitName   bool
}

func NewRepository(db *gorm.DB) *Repository {
	if db == nil {
		return nil
	}
	col := "code"
	var count int64
	if err := db.Raw(`SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'code'`).Scan(&count).Error; err == nil && count == 0 {
		col = "username"
	}
	hasSplitName := true
	var splitCount int64
	if err := db.Raw(`SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'first_name'`).Scan(&splitCount).Error; err == nil && splitCount == 0 {
		hasSplitName = false
	}
	return &Repository{db: db, userCodeColumn: col, hasSplitName: hasSplitName}
}

func (r *Repository) codeCol() string {
	if r.userCodeColumn == "" {
		return "code"
	}
	return r.userCodeColumn
}

func (r *Repository) ListSessions(ctx context.Context, userID uint, includeAll bool, limit int) ([]Session, error) {
	if limit <= 0 || limit > 100 {
		limit = 50
	}
	var sessions []Session
	q := r.db.WithContext(ctx).Table("public.sandbox_chat_sessions AS s")
	if includeAll {
		q = q.Select("s.*, COALESCE(u." + r.codeCol() + ", '') AS user_code").
			Joins("LEFT JOIN public.users AS u ON u.id = s.user_id")
	} else {
		q = q.Select("s.*").Where("s.user_id = ?", userID)
	}
	err := q.Order("s.updated_at DESC").Limit(limit).Find(&sessions).Error
	return sessions, err
}

func (r *Repository) GetSession(ctx context.Context, userID, sessionID uint, includeAll bool) (Session, error) {
	var s Session
	q := r.db.WithContext(ctx).Table("public.sandbox_chat_sessions AS s")
	if includeAll {
		q = q.Select("s.*, COALESCE(u." + r.codeCol() + ", '') AS user_code").
			Joins("LEFT JOIN public.users AS u ON u.id = s.user_id").
			Where("s.id = ?", sessionID)
	} else {
		q = q.Select("s.*").Where("s.id = ? AND s.user_id = ?", sessionID, userID)
	}
	err := q.First(&s).Error
	return s, err
}

func (r *Repository) ListMessages(ctx context.Context, sessionID uint) ([]Message, error) {
	var msgs []Message
	err := r.db.WithContext(ctx).
		Where("session_id = ?", sessionID).
		Order("created_at ASC, id ASC").
		Find(&msgs).Error
	return msgs, err
}

func (r *Repository) CreateSession(ctx context.Context, userID uint, title string) (Session, error) {
	s := Session{
		UserID: userID,
		Title:  title,
	}
	err := r.db.WithContext(ctx).Create(&s).Error
	return s, err
}

func (r *Repository) UserRole(ctx context.Context, userID uint) (string, error) {
	var row struct {
		Role string
	}
	err := r.db.WithContext(ctx).
		Table("public.users").
		Select("role").
		Where("id = ? AND is_active = true", userID).
		First(&row).Error
	return row.Role, err
}

func (r *Repository) ListUsers(ctx context.Context) ([]AssignableUser, error) {
	var users []AssignableUser
	col := r.codeCol()
	nameSelect := "COALESCE(first_name, '') AS first_name, COALESCE(last_name, '') AS last_name"
	orderBy := "role ASC, " + col + " ASC, first_name ASC"
	if !r.hasSplitName {
		nameSelect = "COALESCE(full_name, '') AS first_name, '' AS last_name"
		orderBy = "role ASC, " + col + " ASC, full_name ASC"
	}
	err := r.db.WithContext(ctx).
		Table("public.users").
		Select("id, COALESCE(" + col + ", '') AS code, " + nameSelect + ", COALESCE(role, '') AS role").
		Where("is_active = true").
		Order(orderBy).
		Find(&users).Error
	return users, err
}

func (r *Repository) AssignSessionOwner(ctx context.Context, sessionID, targetUserID uint) (bool, error) {
	res := r.db.WithContext(ctx).
		Model(&Session{}).
		Where("id = ?", sessionID).
		Updates(map[string]any{"user_id": targetUserID, "updated_at": time.Now()})
	return res.RowsAffected > 0, res.Error
}

func (r *Repository) UpdateTitleIfDefault(ctx context.Context, sessionID uint, newTitle string) error {
	return r.db.WithContext(ctx).
		Model(&Session{}).
		Where("id = ? AND title IN ?", sessionID, []string{"New Session", "Sesi Baru"}).
		Updates(map[string]any{"title": newTitle, "updated_at": time.Now()}).Error
}

func (r *Repository) DeleteSession(ctx context.Context, userID, sessionID uint, includeAll bool) (bool, error) {
	q := r.db.WithContext(ctx).Where("id = ?", sessionID)
	if !includeAll {
		q = q.Where("user_id = ?", userID)
	}
	res := q.Delete(&Session{})
	return res.RowsAffected > 0, res.Error
}

func (r *Repository) CountUserMessagesSince(ctx context.Context, userID uint, since time.Time) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).
		Table("public.sandbox_chat_messages AS m").
		Joins("JOIN public.sandbox_chat_sessions AS s ON s.id = m.session_id").
		Where("s.user_id = ? AND m.role = ? AND m.created_at >= ?", userID, "user", since).
		Count(&count).Error
	return count, err
}

func (r *Repository) SaveUserMessage(ctx context.Context, sessionID uint, userText string) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&Message{SessionID: sessionID, Role: "user", Content: userText}).Error; err != nil {
			return err
		}
		return tx.Model(&Session{}).Where("id = ?", sessionID).Update("updated_at", time.Now()).Error
	})
}

func (r *Repository) SaveAssistantMessage(ctx context.Context, sessionID uint, assistantText, convID string, durationMs int64) error {
	dur := int(durationMs)
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&Message{SessionID: sessionID, Role: "assistant", Content: assistantText, DurationMs: &dur}).Error; err != nil {
			return err
		}
		updates := map[string]any{"updated_at": time.Now()}
		if convID != "" {
			updates["agy_conversation_id"] = convID
		}
		return tx.Model(&Session{}).Where("id = ?", sessionID).Updates(updates).Error
	})
}
