package helper

import "testing"

func TestTerbilangID(t *testing.T) {
	cases := []struct {
		in   int64
		want string
	}{
		{0, "nol"},
		{1, "satu"},
		{11, "sebelas"},
		{15, "lima belas"},
		{100, "seratus"},
		{1000, "seribu"},
		{1500000, "satu juta lima ratus ribu"},
		{-42, "minus empat puluh dua"},
	}
	for _, tc := range cases {
		if got := TerbilangID(tc.in); got != tc.want {
			t.Errorf("TerbilangID(%d) = %q, want %q", tc.in, got, tc.want)
		}
	}
}
