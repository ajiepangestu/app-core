package password

import (
	"testing"
)

func TestPasswordHashAndCompare(t *testing.T) {
	plain := "SecretPassw0rd!123"

	hashed, err := Hash(plain)
	if err != nil {
		t.Fatalf("unexpected hash error: %v", err)
	}
	if hashed == "" || hashed == plain {
		t.Fatalf("invalid generated hash: %q", hashed)
	}

	if !Compare(hashed, plain) {
		t.Fatalf("expected Compare to succeed for matching password")
	}

	if Compare(hashed, "WrongPassw0rd") {
		t.Fatalf("expected Compare to fail for mismatched password")
	}
}

func TestPasswordEmptyCompare(t *testing.T) {
	if Compare("", "password") {
		t.Fatalf("expected Compare to return false when hash is empty")
	}
	if Compare("$2a$12$somehash", "") {
		t.Fatalf("expected Compare to return false when plain is empty")
	}
	if Compare("", "") {
		t.Fatalf("expected Compare to return false when both are empty")
	}
}
