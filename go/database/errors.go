package database

import (
	"errors"

	"github.com/jackc/pgx/v5/pgconn"
	"gorm.io/gorm"

	"github.com/ajiepangestu/app-core/go/problem"
)

// IsRecordNotFound reports whether err is gorm.ErrRecordNotFound.
func IsRecordNotFound(err error) bool {
	return errors.Is(err, gorm.ErrRecordNotFound)
}

// WrapError maps common GORM/PostgreSQL errors into RFC 9457 Problem Details errors.
func WrapError(operation string, err error) error {
	if err == nil {
		return nil
	}
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return problem.NotFound("The requested record was not found.")
	}
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) {
		switch pgErr.Code {
		case "23505":
			return problem.Conflict("The record already exists or duplicate key violation occurred.")
		case "23503":
			return problem.Conflict("The record cannot be deleted or modified because it is referenced by other records.")
		case "23502", "23514", "22P02":
			return problem.Wrap("database.constraint_violation", "The record violates database format constraints.", err)
		}
	}
	return problem.Internal(operation, err)
}

func MapError(operation string, err error, notFoundCode, notFoundDetail string) error {
	if err == nil {
		return nil
	}
	if errors.Is(err, gorm.ErrRecordNotFound) && notFoundCode != "" {
		return problem.New(notFoundCode, notFoundDetail)
	}
	var postgresError *pgconn.PgError
	if errors.As(err, &postgresError) {
		switch postgresError.Code {
		case "23505", "23503":
			return problem.Wrap("database.conflict", "The request conflicts with existing or referenced data.", err)
		case "23502", "23514", "22P02":
			return problem.Wrap("database.constraint_violation", "The request violates a database constraint.", err)
		}
	}
	return problem.Internal(operation, err)
}

func RequireRows(operation string, result *gorm.DB, notFoundCode, notFoundDetail string) error {
	if result.Error != nil {
		return MapError(operation, result.Error, notFoundCode, notFoundDetail)
	}
	if result.RowsAffected == 0 {
		return problem.New(notFoundCode, notFoundDetail)
	}
	return nil
}
