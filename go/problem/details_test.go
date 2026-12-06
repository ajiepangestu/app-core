package problem

import (
	"encoding/json"
	"testing"
)

func TestDetailsJSONSerialization(t *testing.T) {
	d := Details{
		Type:     "https://kingmobilindo.com/problems/validation-failed",
		Title:    "Validation Failed",
		Status:   400,
		Detail:   "Invalid request",
		Instance: "/api/users",
		Code:     "validation.failed",
		TraceID:  "req_123",
		InvalidParams: []FieldViolation{
			{Field: "email", Pointer: "#/email", Detail: "invalid email", Code: "email"},
		},
	}

	raw, err := json.Marshal(d)
	if err != nil {
		t.Fatalf("json.Marshal(Details) error = %v", err)
	}

	var decoded Details
	if err := json.Unmarshal(raw, &decoded); err != nil {
		t.Fatalf("json.Unmarshal(Details) error = %v", err)
	}
	if decoded.Status != 400 || decoded.Code != "validation.failed" || len(decoded.InvalidParams) != 1 {
		t.Fatalf("unexpected decoded Details: %+v", decoded)
	}
}
