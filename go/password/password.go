package password

import (
	"golang.org/x/crypto/bcrypt"
)

const defaultCost = 12

// Hash generates a bcrypt hash of the password
func Hash(plain string) (string, error) {
	hash, err := bcrypt.GenerateFromPassword([]byte(plain), defaultCost)
	if err != nil {
		return "", err
	}
	return string(hash), nil
}

// Compare checks if the provided plain password matches the bcrypt hash
func Compare(hash, plain string) bool {
	if hash == "" || plain == "" {
		return false
	}
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(plain)) == nil
}
