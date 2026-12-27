package database

import (
	"errors"
	"testing"

	"github.com/jackc/pgx/v5/pgconn"
	"gorm.io/gorm"
)

func TestIsRecordNotFound(t *testing.T) {
	if !IsRecordNotFound(gorm.ErrRecordNotFound) {
		t.Fatal("expected true for gorm.ErrRecordNotFound")
	}
	if IsRecordNotFound(errors.New("other")) {
		t.Fatal("expected false for generic error")
	}
}

func TestWrapErrorAndMapError(t *testing.T) {
	if WrapError("op", nil) != nil {
		t.Fatal("expected nil for nil error")
	}
	if MapError("op", nil, "not_found", "missing") != nil {
		t.Fatal("expected nil for nil error")
	}

	cases := []struct {
		name string
		err  error
	}{
		{"not_found", gorm.ErrRecordNotFound},
		{"unique", &pgconn.PgError{Code: "23505"}},
		{"fk", &pgconn.PgError{Code: "23503"}},
		{"notnull", &pgconn.PgError{Code: "23502"}},
		{"check", &pgconn.PgError{Code: "23514"}},
		{"invalid_text", &pgconn.PgError{Code: "22P02"}},
		{"generic", errors.New("boom")},
	}
	for _, tc := range cases {
		if err := WrapError("op."+tc.name, tc.err); err == nil {
			t.Fatalf("WrapError(%s) returned nil", tc.name)
		}
		if err := MapError("op."+tc.name, tc.err, "item.not_found", "not found"); err == nil {
			t.Fatalf("MapError(%s) returned nil", tc.name)
		}
	}

	if err := RequireRows("op", &gorm.DB{Error: gorm.ErrRecordNotFound}, "item.not_found", "missing"); err == nil {
		t.Fatal("expected error from RequireRows on DB error")
	}
	if err := RequireRows("op", &gorm.DB{RowsAffected: 0}, "item.not_found", "missing"); err == nil {
		t.Fatal("expected error from RequireRows on 0 rows")
	}
	if err := RequireRows("op", &gorm.DB{RowsAffected: 1}, "item.not_found", "missing"); err != nil {
		t.Fatalf("unexpected error from RequireRows on 1 row: %v", err)
	}
}
