package tx

import (
	"context"

	"gorm.io/gorm"
)

type contextKey struct{}

// Manager runs business operations atomically across multiple repositories or sub-modules.
type Manager interface {
	WithinTransaction(ctx context.Context, fn func(txCtx context.Context) error) error
}

type gormManager struct {
	db *gorm.DB
}

// NewManager creates a GORM-backed transaction Manager.
func NewManager(db *gorm.DB) Manager {
	return &gormManager{db: db}
}

func (m *gormManager) WithinTransaction(ctx context.Context, fn func(txCtx context.Context) error) error {
	if active, ok := FromContext(ctx); ok && active != nil {
		return fn(ctx)
	}
	return m.db.WithContext(ctx).Transaction(func(txDB *gorm.DB) error {
		return fn(WithDB(ctx, txDB))
	})
}

// WithDB attaches a transaction *gorm.DB to ctx.
func WithDB(ctx context.Context, db *gorm.DB) context.Context {
	return context.WithValue(ctx, contextKey{}, db)
}

// FromContext returns the active transaction *gorm.DB from ctx, if any.
func FromContext(ctx context.Context) (*gorm.DB, bool) {
	if ctx == nil {
		return nil, false
	}
	db, ok := ctx.Value(contextKey{}).(*gorm.DB)
	return db, ok && db != nil
}

// DB returns the active transaction *gorm.DB from ctx, or fallback bound to ctx.
func DB(ctx context.Context, fallback *gorm.DB) *gorm.DB {
	if active, ok := FromContext(ctx); ok {
		return active.WithContext(ctx)
	}
	return fallback.WithContext(ctx)
}
