package helper

import (
	"strings"
	"unicode"
)

// NormalizePhone standardizes Indonesian phone numbers into the format "08XXXXXXXXXX"
// or a clean digit string.
//
// Rules:
// 1. Strip all spaces, dashes, dots, parentheses, slashes, and separators.
// 2. If it starts with "+62", replace "+62" with "0".
// 3. If it starts with "62" (and has more digits), replace "62" with "0".
// 4. If it starts with "8" (e.g. 87830416000), prepend "0".
// 5. If it already starts with "0", keep as is.
// 6. Graceful fallback: If input is unusual/empty, return cleaned string without breaking.
func NormalizePhone(raw string) string {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return ""
	}

	// Remove spaces, hyphens, and common punctuation
	var sb strings.Builder
	hasLeadingPlus := strings.HasPrefix(raw, "+")

	for _, r := range raw {
		if unicode.IsDigit(r) {
			sb.WriteRune(r)
		}
	}

	digits := sb.String()
	if digits == "" {
		return ""
	}

	// 1. Check +62 / 62 prefix
	if strings.HasPrefix(digits, "62") && (hasLeadingPlus || len(digits) >= 10) {
		remainder := digits[2:]
		// If remainder already starts with "0" (e.g. +62 0878...), trim excess leading zeros and ensure single "0"
		if strings.HasPrefix(remainder, "0") {
			return "0" + strings.TrimLeft(remainder, "0")
		}
		return "0" + remainder
	}

	// 2. Check double zero typo (e.g. 00878...)
	if strings.HasPrefix(digits, "00") {
		return "0" + strings.TrimLeft(digits, "0")
	}

	// 3. Check numbers starting directly with 8 (e.g. 878...)
	if strings.HasPrefix(digits, "8") && len(digits) >= 9 {
		return "0" + digits
	}

	return digits
}
