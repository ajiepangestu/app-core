// Package types provides shared custom scalar types for JSON binding and serialization.
package types

import (
	"database/sql/driver"
	"fmt"
	"time"
)

// DateOnly is a time.Time wrapper that marshals/unmarshals JSON as a "YYYY-MM-DD" string.
// Use this type in DTOs for fields backed by DATE columns when the client sends date-only strings.
type DateOnly struct {
	time.Time
}

const dateLayout = "2006-01-02"

// UnmarshalJSON accepts "YYYY-MM-DD" strings or null/empty.
func (d *DateOnly) UnmarshalJSON(data []byte) error {
	s := string(data)
	// Strip surrounding quotes.
	if len(s) >= 2 && s[0] == '"' && s[len(s)-1] == '"' {
		s = s[1 : len(s)-1]
	}
	if s == "null" || s == "" {
		d.Time = time.Time{}
		return nil
	}
	t, err := time.Parse(dateLayout, s)
	if err != nil {
		return fmt.Errorf("types.DateOnly: cannot parse %q as date (expected YYYY-MM-DD)", s)
	}
	d.Time = t
	return nil
}

// MarshalJSON emits a "YYYY-MM-DD" string.
func (d DateOnly) MarshalJSON() ([]byte, error) {
	if d.Time.IsZero() {
		return []byte("null"), nil
	}
	return []byte(`"` + d.Time.Format(dateLayout) + `"`), nil
}

// ToTimePtr returns a *time.Time, or nil when the DateOnly is zero.
func (d *DateOnly) ToTimePtr() *time.Time {
	if d == nil || d.Time.IsZero() {
		return nil
	}
	t := d.Time
	return &t
}

// Value implements driver.Valuer so GORM can persist DateOnly directly if needed.
func (d DateOnly) Value() (driver.Value, error) {
	if d.Time.IsZero() {
		return nil, nil
	}
	return d.Time, nil
}

// Scan implements database/sql.Scanner so GORM and database drivers can scan directly into DateOnly.
func (d *DateOnly) Scan(value any) error {
	if value == nil {
		d.Time = time.Time{}
		return nil
	}
	switch v := value.(type) {
	case time.Time:
		d.Time = v
		return nil
	case []byte:
		return d.UnmarshalJSON(v)
	case string:
		return d.UnmarshalJSON([]byte(`"` + v + `"`))
	default:
		return fmt.Errorf("types.DateOnly: cannot scan %T into DateOnly", value)
	}
}
