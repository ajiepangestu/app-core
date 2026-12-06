package types

import (
	"encoding/json"
	"testing"
	"time"
)

func TestDateOnly_JSON(t *testing.T) {
	type wrapper struct {
		Date DateOnly `json:"date"`
	}

	raw := `{"date":"2026-05-15"}`
	var w wrapper
	if err := json.Unmarshal([]byte(raw), &w); err != nil {
		t.Fatalf("unexpected unmarshal error: %v", err)
	}

	expectedYear, expectedMonth, expectedDay := 2026, time.Month(5), 15
	if w.Date.Year() != expectedYear || w.Date.Month() != expectedMonth || w.Date.Day() != expectedDay {
		t.Fatalf("expected %d-%d-%d, got %v", expectedYear, expectedMonth, expectedDay, w.Date.Time)
	}

	marshaled, err := json.Marshal(w)
	if err != nil {
		t.Fatalf("unexpected marshal error: %v", err)
	}
	if string(marshaled) != raw {
		t.Fatalf("expected %s, got %s", raw, string(marshaled))
	}
}

func TestDateOnly_NullAndZero(t *testing.T) {
	type wrapper struct {
		Date *DateOnly `json:"date"`
	}

	raw := `{"date":null}`
	var w wrapper
	if err := json.Unmarshal([]byte(raw), &w); err != nil {
		t.Fatalf("unexpected unmarshal error: %v", err)
	}
	if w.Date != nil && !w.Date.IsZero() {
		t.Fatalf("expected nil or zero date, got %v", w.Date)
	}

	var d DateOnly
	if ptr := d.ToTimePtr(); ptr != nil {
		t.Fatalf("expected nil time pointer from zero DateOnly, got %v", ptr)
	}

	val, err := d.Value()
	if err != nil || val != nil {
		t.Fatalf("expected (nil, nil) from zero DateOnly value, got (%v, %v)", val, err)
	}
}

func TestDateOnly_Scan(t *testing.T) {
	now := time.Date(2026, 10, 8, 0, 0, 0, 0, time.UTC)
	var d DateOnly

	// Scan time.Time
	if err := d.Scan(now); err != nil {
		t.Fatalf("unexpected error scanning time.Time: %v", err)
	}
	if d.Year() != 2026 || d.Month() != 10 || d.Day() != 8 {
		t.Fatalf("unexpected date after scan: %v", d.Time)
	}

	// Scan string
	if err := d.Scan("2026-12-25"); err != nil {
		t.Fatalf("unexpected error scanning string: %v", err)
	}
	if d.Month() != 12 || d.Day() != 25 {
		t.Fatalf("unexpected date after string scan: %v", d.Time)
	}

	// Scan []byte
	if err := d.Scan([]byte(`"2026-01-01"`)); err != nil {
		t.Fatalf("unexpected error scanning []byte: %v", err)
	}
	if d.Month() != 1 || d.Day() != 1 {
		t.Fatalf("unexpected date after []byte scan: %v", d.Time)
	}

	// Scan nil
	if err := d.Scan(nil); err != nil {
		t.Fatalf("unexpected error scanning nil: %v", err)
	}
	if !d.IsZero() {
		t.Fatalf("expected zero time after scanning nil, got %v", d.Time)
	}
}
