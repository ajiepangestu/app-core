package password

import (
	"crypto/sha256"
	"encoding/base64"
	"fmt"
	"testing"

	"golang.org/x/crypto/pbkdf2"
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

func TestNeedsRehash(t *testing.T) {
	if !NeedsRehash("pbkdf2_sha256$1000$salt$hash") {
		t.Fatalf("expected NeedsRehash to be true for pbkdf2_sha256")
	}
	if NeedsRehash("$2a$12$somehash") {
		t.Fatalf("expected NeedsRehash to be false for bcrypt")
	}
}

func TestComparePBKDF2SHA256(t *testing.T) {
	salt := "mysalt"
	plain := "MySecret123!"
	iterations := 1000
	derived := pbkdf2.Key([]byte(plain), []byte(salt), iterations, 32, sha256.New)
	encoded := fmt.Sprintf("pbkdf2_sha256$%d$%s$%s", iterations, salt, base64.StdEncoding.EncodeToString(derived))

	if !Compare(encoded, plain) {
		t.Fatalf("expected Compare to succeed for valid pbkdf2_sha256 hash")
	}
	if Compare(encoded, "WrongPassword") {
		t.Fatalf("expected Compare to fail for wrong password")
	}

	invalidCases := []string{
		"pbkdf2_sha256$1000$salt",
		"pbkdf2_sha256$notanint$salt$AAAA",
		"pbkdf2_sha256$0$salt$AAAA",
		"pbkdf2_sha256$1000$salt$!!!invalid-base64!!!",
		"pbkdf2_sha256$1000$salt$",
	}
	for _, tc := range invalidCases {
		if Compare(tc, plain) {
			t.Fatalf("expected Compare to fail for invalid hash %q", tc)
		}
	}
}
