package helper

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestNormalizePhone(t *testing.T) {
	tests := []struct {
		name     string
		input    string
		expected string
	}{
		{
			name:     "standard with +62, space and hyphen",
			input:    "+62 878-3041-6000",
			expected: "087830416000",
		},
		{
			name:     "spaced starting with 0",
			input:    "0878 3041 6000",
			expected: "087830416000",
		},
		{
			name:     "hyphenated starting with 0",
			input:    "0878-3041-6000",
			expected: "087830416000",
		},
		{
			name:     "with 62 prefix and space and hyphen",
			input:    "62 878-3041-6000",
			expected: "087830416000",
		},
		{
			name:     "with 62 prefix without separator",
			input:    "6287830416000",
			expected: "087830416000",
		},
		{
			name:     "with +62 prefix without separator",
			input:    "+6287830416000",
			expected: "087830416000",
		},
		{
			name:     "already normalized",
			input:    "087830416000",
			expected: "087830416000",
		},
		{
			name:     "starting with 8 directly",
			input:    "878-3041-6000",
			expected: "087830416000",
		},
		{
			name:     "empty string",
			input:    "",
			expected: "",
		},
		{
			name:     "whitespace only",
			input:    "   ",
			expected: "",
		},
		{
			name:     "telephone with parenthesis",
			input:    "(021) 555-1234",
			expected: "0215551234",
		},
		{
			name:     "prefix +62 followed by 08 typo",
			input:    "+62 0878-3041-6000",
			expected: "087830416000",
		},
		{
			name:     "prefix 62 followed by 08 without spaces",
			input:    "62087830416000",
			expected: "087830416000",
		},
		{
			name:     "double zero leading typo",
			input:    "0087830416000",
			expected: "087830416000",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := NormalizePhone(tt.input)
			assert.Equal(t, tt.expected, result)
		})
	}
}
