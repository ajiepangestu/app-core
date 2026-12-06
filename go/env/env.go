package env

import (
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"
)

// Get returns the environment variable value or fallback when empty.
func Get(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

// Required returns the trimmed environment variable value or an error when empty.
func Required(key string) (string, error) {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		return "", fmt.Errorf("%s is required", key)
	}
	return value, nil
}

// Hour parses an integer hour between 0 and 23 from key or fallback.
func Hour(key, fallback string) (int, error) {
	value := Get(key, fallback)
	hour, err := strconv.Atoi(value)
	if err != nil || hour < 0 || hour > 23 {
		return 0, fmt.Errorf("%s must be an integer hour between 0 and 23", key)
	}
	return hour, nil
}

// PositiveDuration parses a positive duration from key or fallback.
func PositiveDuration(key, fallback string) (time.Duration, error) {
	value := Get(key, fallback)
	duration, err := time.ParseDuration(value)
	if err != nil || duration <= 0 {
		return 0, fmt.Errorf("%s must be a positive duration", key)
	}
	return duration, nil
}

// PositiveInt parses a positive integer from key or fallback.
func PositiveInt(key, fallback string) (int, error) {
	value := Get(key, fallback)
	number, err := strconv.Atoi(value)
	if err != nil || number <= 0 {
		return 0, fmt.Errorf("%s must be a positive integer", key)
	}
	return number, nil
}

// SplitCSV splits a comma-separated string, trimming whitespace and dropping empty items.
func SplitCSV(value string) []string {
	if strings.TrimSpace(value) == "" {
		return nil
	}
	parts := strings.Split(value, ",")
	result := make([]string, 0, len(parts))
	for _, part := range parts {
		if item := strings.TrimSpace(part); item != "" {
			result = append(result, item)
		}
	}
	return result
}
