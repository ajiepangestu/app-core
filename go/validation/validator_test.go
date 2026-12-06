package validation

import (
	"errors"
	"testing"

	"github.com/go-playground/validator/v10"
)

func TestValidateReportsJSONFieldName(t *testing.T) {
	type input struct {
		AllowedOwnerIDs []uint `json:"allowed_owner_ids" validate:"required"`
	}

	err := New().Validate(input{})
	var validationErrors validator.ValidationErrors
	if !errors.As(err, &validationErrors) || len(validationErrors) != 1 {
		t.Fatalf("validation error = %#v", err)
	}
	if got := validationErrors[0].Field(); got != "allowed_owner_ids" {
		t.Fatalf("field = %q", got)
	}
}
