package query

import "testing"

func TestParseOrdering(t *testing.T) {
	t.Parallel()

	allowed := map[string]string{
		"name":       "name",
		"created_at": "records.created_at",
	}

	tests := []struct {
		name     string
		value    string
		fallback string
		want     string
	}{
		{name: "ascending", value: "name", fallback: "id DESC", want: "name ASC NULLS LAST"},
		{name: "ascending_suffix", value: "name asc", fallback: "id DESC", want: "name ASC NULLS LAST"},
		{name: "descending", value: "-created_at", fallback: "id DESC", want: "records.created_at DESC NULLS LAST"},
		{name: "descending_suffix", value: "created_at desc", fallback: "id DESC", want: "records.created_at DESC NULLS LAST"},
		{name: "unknown", value: "password", fallback: "id DESC", want: "id DESC"},
		{name: "injection", value: "name; DROP TABLE users", fallback: "id DESC", want: "id DESC"},
		{name: "empty", fallback: "id DESC", want: "id DESC"},
	}

	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			if got := ParseOrdering(tt.value, allowed, tt.fallback); got != tt.want {
				t.Fatalf("ParseOrdering(%q) = %q, want %q", tt.value, got, tt.want)
			}
		})
	}
}
