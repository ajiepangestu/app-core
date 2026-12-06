package helper

import (
	"strconv"
	"strings"
)

func FormatIDR(value int64) string {
	digits := strconv.FormatInt(value, 10)
	start := 0
	if strings.HasPrefix(digits, "-") {
		start = 1
	}
	for index := len(digits) - 3; index > start; index -= 3 {
		digits = digits[:index] + "." + digits[index:]
	}
	return "Rp " + digits
}
