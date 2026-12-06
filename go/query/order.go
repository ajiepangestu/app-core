package query

import (
	"fmt"
	"strings"

	"github.com/ajiepangestu/app-core/go/problem"
)

// ParseOrdering converts a public ordering value to a trusted SQL ORDER BY
// expression. Only columns declared in allowed can reach the database.
func ParseOrdering(value string, allowed map[string]string, fallback string) string {
	sqlOrder, err := ValidateOrdering(value, allowed, fallback)
	if err != nil {
		return fallback
	}
	return sqlOrder
}

// ValidateOrdering strictly checks the ordering value against allowed columns.
// If the sort field is invalid, it returns an RFC 9457 Problem Details error.
func ValidateOrdering(value string, allowed map[string]string, defaultOrder string) (string, error) {
	value = strings.TrimSpace(value)
	if value == "" {
		return defaultOrder, nil
	}

	descending := false
	key := value

	lower := strings.ToLower(key)
	if strings.HasSuffix(lower, " nulls last") {
		key = strings.TrimSpace(key[:len(key)-11])
	} else if strings.HasSuffix(lower, " nulls first") {
		key = strings.TrimSpace(key[:len(key)-12])
	}

	if strings.HasPrefix(key, "-") {
		descending = true
		key = strings.TrimPrefix(key, "-")
	} else if strings.HasSuffix(strings.ToLower(key), " desc") {
		descending = true
		key = strings.TrimSpace(key[:len(key)-5])
	} else if strings.HasSuffix(strings.ToLower(key), " asc") {
		descending = false
		key = strings.TrimSpace(key[:len(key)-4])
	}

	column, ok := allowed[key]
	if !ok {
		return "", problem.New(
			"query.invalid_sort",
			fmt.Sprintf("Invalid sort field '%s'. Allowed sort fields are: %s.", key, allowedKeysString(allowed)),
		).WithField("#/order", fmt.Sprintf("Sort field '%s' is not supported.", key), "invalid")
	}

	if descending {
		return column + " DESC NULLS LAST", nil
	}
	return column + " ASC NULLS LAST", nil
}

func allowedKeysString(allowed map[string]string) string {
	keys := make([]string, 0, len(allowed))
	for k := range allowed {
		keys = append(keys, k)
	}
	return strings.Join(keys, ", ")
}
