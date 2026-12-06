package database

import "testing"

func TestEscapeLike(t *testing.T) {
	cases := []struct {
		in   string
		want string
	}{
		{"avanza", "avanza"},
		{"100%_test", `100\%\_test`},
		{`a\b%c_d`, `a\\b\%c\_d`},
		{"", ""},
	}
	for _, tc := range cases {
		if got := EscapeLike(tc.in); got != tc.want {
			t.Errorf("EscapeLike(%q) = %q, want %q", tc.in, got, tc.want)
		}
	}
}
