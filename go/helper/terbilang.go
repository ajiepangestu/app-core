package helper

import "strings"

var terbilangUnits = []string{
	"", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan",
	"sepuluh", "sebelas",
}

// TerbilangID converts a non-negative integer amount into Indonesian words.
func TerbilangID(n int64) string {
	if n == 0 {
		return "nol"
	}
	if n < 0 {
		return "minus " + TerbilangID(-n)
	}
	return strings.Join(strings.Fields(terbilangRecursive(n)), " ")
}

func terbilangRecursive(n int64) string {
	switch {
	case n < 12:
		return terbilangUnits[n]
	case n < 20:
		return terbilangRecursive(n-10) + " belas"
	case n < 100:
		return terbilangRecursive(n/10) + " puluh " + terbilangRecursive(n%10)
	case n < 200:
		return "seratus " + terbilangRecursive(n-100)
	case n < 1000:
		return terbilangRecursive(n/100) + " ratus " + terbilangRecursive(n%100)
	case n < 2000:
		return "seribu " + terbilangRecursive(n-1000)
	case n < 1_000_000:
		return terbilangRecursive(n/1000) + " ribu " + terbilangRecursive(n%1000)
	case n < 1_000_000_000:
		return terbilangRecursive(n/1_000_000) + " juta " + terbilangRecursive(n%1_000_000)
	case n < 1_000_000_000_000:
		return terbilangRecursive(n/1_000_000_000) + " miliar " + terbilangRecursive(n%1_000_000_000)
	default:
		return terbilangRecursive(n/1_000_000_000_000) + " triliun " + terbilangRecursive(n%1_000_000_000_000)
	}
}
