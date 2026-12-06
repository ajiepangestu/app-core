package problem

import (
	"errors"
	"testing"
)

func TestAppErrorBehavior(t *testing.T) {
	rootErr := errors.New("connection refused")
	err := Wrap("database.unavailable", "Database unavailable", rootErr).
		WithField("#/email", "must be valid", "email")

	if err.Error() != "Database unavailable" {
		t.Fatalf("Error() = %q, want %q", err.Error(), "Database unavailable")
	}
	if !errors.Is(err, rootErr) {
		t.Fatal("expected Unwrap() to match wrapped root error")
	}
	if len(err.InvalidParams) != 1 || err.InvalidParams[0].Field != "email" || err.InvalidParams[0].Pointer != "#/email" {
		t.Fatalf("unexpected InvalidParams: %+v", err.InvalidParams)
	}

	codeOnly := New("auth.forbidden", "")
	if codeOnly.Error() != "auth.forbidden" {
		t.Fatalf("Error() fallback = %q, want auth.forbidden", codeOnly.Error())
	}

	wrapped := Internal("save record", rootErr)
	if !errors.Is(wrapped, rootErr) {
		t.Fatal("expected Internal() to wrap root error")
	}
}
