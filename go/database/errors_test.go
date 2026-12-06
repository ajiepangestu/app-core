package database

import (
	"errors"
	"testing"

	"github.com/jackc/pgx/v5/pgconn"
	"gorm.io/gorm"

	"github.com/ajiepangestu/app-core/go/problem"
)

func TestMapError(t *testing.T) {
	tests := []struct {
		name       string
		err        error
		wantStatus int
	}{
		{name: "not found", err: gorm.ErrRecordNotFound, wantStatus: 404},
		{name: "unique conflict", err: &pgconn.PgError{Code: "23505"}, wantStatus: 409},
		{name: "foreign key conflict", err: &pgconn.PgError{Code: "23503"}, wantStatus: 409},
		{name: "check violation", err: &pgconn.PgError{Code: "23514"}, wantStatus: 422},
		{name: "operational failure", err: errors.New("connection reset"), wantStatus: 500},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			mapped := MapError("test operation", test.err, "stock_unit.not_found", "Stock unit not found.")
			if got := problem.Status(mapped); got != test.wantStatus {
				t.Fatalf("status = %d, want %d", got, test.wantStatus)
			}
		})
	}
}

func TestRequireRows(t *testing.T) {
	err := RequireRows("update", &gorm.DB{RowsAffected: 0}, "stock_unit.not_found", "Stock unit not found.")
	if got := problem.Status(err); got != 404 {
		t.Fatalf("status = %d, want 404", got)
	}
}
