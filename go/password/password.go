package password

import (
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"strconv"
	"strings"

	"golang.org/x/crypto/bcrypt"
	"golang.org/x/crypto/pbkdf2"
)

const defaultCost = 12

// Hash generates a bcrypt hash of the password.
func Hash(plain string) (string, error) {
	hash, err := bcrypt.GenerateFromPassword([]byte(plain), defaultCost)
	if err != nil {
		return "", err
	}
	return string(hash), nil
}

// NeedsRehash reports whether a stored hash should be upgraded to bcrypt on login.
func NeedsRehash(hash string) bool {
	return strings.HasPrefix(hash, "pbkdf2_sha256$")
}

// Compare checks if the provided plain password matches bcrypt or pbkdf2_sha256 hashes.
func Compare(hash, plain string) bool {
	if hash == "" || plain == "" {
		return false
	}
	if strings.HasPrefix(hash, "pbkdf2_sha256$") {
		return comparePBKDF2SHA256(hash, plain)
	}
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(plain)) == nil
}

func comparePBKDF2SHA256(encoded, plain string) bool {
	parts := strings.SplitN(encoded, "$", 4)
	if len(parts) != 4 || parts[0] != "pbkdf2_sha256" {
		return false
	}
	iterations, err := strconv.Atoi(parts[1])
	if err != nil || iterations <= 0 {
		return false
	}
	salt := parts[2]
	expected, err := base64.StdEncoding.DecodeString(parts[3])
	if err != nil || len(expected) == 0 {
		return false
	}
	derived := pbkdf2.Key([]byte(plain), []byte(salt), iterations, len(expected), sha256.New)
	return subtle.ConstantTimeCompare(derived, expected) == 1
}
