package problem

import (
	"fmt"
	"strings"
)

type AppError struct {
	Code          string
	Detail        string
	InvalidParams []FieldViolation
	Cause         error
}

func New(code, detail string) *AppError {
	return &AppError{Code: code, Detail: detail}
}

func Wrap(code, detail string, cause error) *AppError {
	return &AppError{Code: code, Detail: detail, Cause: cause}
}

func NotFound(detail string) *AppError {
	return &AppError{Code: "resource.not_found", Detail: detail}
}

func Forbidden(detail string) *AppError {
	return &AppError{Code: "auth.forbidden", Detail: detail}
}

func Conflict(detail string) *AppError {
	return &AppError{Code: "resource.conflict", Detail: detail}
}

func Unavailable(detail string) *AppError {
	return &AppError{Code: "service.unavailable", Detail: detail}
}

func Validation(field, detail string) *AppError {
	err := &AppError{
		Code:   "validation.failed",
		Detail: detail,
	}
	return err.WithField("#/"+field, detail, "validation")
}

func (e *AppError) Error() string {
	if e.Detail != "" {
		return e.Detail
	}
	return e.Code
}

func (e *AppError) Unwrap() error { return e.Cause }

// WithField identifies a request field that caused the problem. Pointer uses
// RFC 6901 JSON Pointer syntax because invalid_params follows RFC 9457's
// recommended extension pattern for field-level validation failures.
func (e *AppError) WithField(pointer, detail, code string) *AppError {
	field := strings.TrimPrefix(pointer, "#/")
	e.InvalidParams = append(e.InvalidParams, FieldViolation{
		Field:   field,
		Pointer: pointer,
		Detail:  detail,
		Code:    code,
	})
	return e
}

func Internal(operation string, cause error) error {
	return fmt.Errorf("%s: %w", operation, cause)
}
