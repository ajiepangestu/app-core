package env

import (
	"reflect"
	"testing"
	"time"
)

func TestGetAndRequired(t *testing.T) {
	t.Setenv("TEST_ENV_GET", "hello")
	if got := Get("TEST_ENV_GET", "fallback"); got != "hello" {
		t.Fatalf("Get() = %q, want hello", got)
	}
	if got := Get("TEST_ENV_MISSING", "fallback"); got != "fallback" {
		t.Fatalf("Get() missing = %q, want fallback", got)
	}
	if got, err := Required("TEST_ENV_GET"); err != nil || got != "hello" {
		t.Fatalf("Required() = (%q, %v), want (hello, nil)", got, err)
	}
	if _, err := Required("TEST_ENV_MISSING"); err == nil {
		t.Fatal("expected error for missing required env")
	}
}

func TestHourPositiveDurationAndPositiveInt(t *testing.T) {
	t.Setenv("TEST_HOUR", "9")
	if got, err := Hour("TEST_HOUR", "8"); err != nil || got != 9 {
		t.Fatalf("Hour() = (%d, %v), want (9, nil)", got, err)
	}
	t.Setenv("TEST_HOUR", "24")
	if _, err := Hour("TEST_HOUR", "8"); err == nil {
		t.Fatal("expected error for hour=24")
	}

	if got, err := PositiveDuration("TEST_DUR_MISSING", "15m"); err != nil || got != 15*time.Minute {
		t.Fatalf("PositiveDuration() = (%v, %v), want (15m, nil)", got, err)
	}
	t.Setenv("TEST_DUR", "-1s")
	if _, err := PositiveDuration("TEST_DUR", "15m"); err == nil {
		t.Fatal("expected error for negative duration")
	}

	if got, err := PositiveInt("TEST_INT_MISSING", "10"); err != nil || got != 10 {
		t.Fatalf("PositiveInt() = (%d, %v), want (10, nil)", got, err)
	}
	t.Setenv("TEST_INT", "0")
	if _, err := PositiveInt("TEST_INT", "10"); err == nil {
		t.Fatal("expected error for 0")
	}
}

func TestSplitCSV(t *testing.T) {
	if got := SplitCSV("   "); got != nil {
		t.Fatalf("SplitCSV(empty) = %#v, want nil", got)
	}
	want := []string{"http://localhost:3000", "https://example.com"}
	if got := SplitCSV(" http://localhost:3000 , , https://example.com "); !reflect.DeepEqual(got, want) {
		t.Fatalf("SplitCSV() = %#v, want %#v", got, want)
	}
}
