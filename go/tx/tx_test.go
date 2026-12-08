package tx

import (
	"context"
	"testing"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func openDryRunDB(t *testing.T) *gorm.DB {
	t.Helper()
	db, err := gorm.Open(
		postgres.New(postgres.Config{DSN: "host=localhost user=test dbname=test", PreferSimpleProtocol: true}),
		&gorm.Config{DryRun: true, DisableAutomaticPing: true},
	)
	if err != nil {
		t.Fatalf("failed to open dry-run db: %v", err)
	}
	return db
}

func TestContextTransactionPropagation(t *testing.T) {
	fallback := openDryRunDB(t)
	txDB := openDryRunDB(t)

	ctx := context.Background()
	if got, ok := FromContext(ctx); ok || got != nil {
		t.Fatalf("expected no transaction in empty context, got %v", got)
	}
	if got := DB(ctx, fallback); got == nil {
		t.Fatal("expected fallback DB when context has no transaction")
	}

	txCtx := WithDB(ctx, txDB)
	got, ok := FromContext(txCtx)
	if !ok || got != txDB {
		t.Fatalf("expected txDB from context, got %v (ok=%v)", got, ok)
	}
	if resolved := DB(txCtx, fallback); resolved == nil {
		t.Fatal("expected non-nil resolved DB")
	}
}

func TestWithinTransactionReusesActiveContext(t *testing.T) {
	fallback := openDryRunDB(t)
	active := openDryRunDB(t)
	mgr := NewManager(fallback)

	called := false
	err := mgr.WithinTransaction(WithDB(context.Background(), active), func(txCtx context.Context) error {
		called = true
		got, ok := FromContext(txCtx)
		if !ok || got != active {
			t.Fatalf("expected active transaction to be reused, got %v", got)
		}
		return nil
	})
	if err != nil {
		t.Fatalf("WithinTransaction returned error: %v", err)
	}
	if !called {
		t.Fatal("expected callback to be called")
	}
}
