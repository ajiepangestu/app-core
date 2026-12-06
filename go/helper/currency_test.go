package helper

import (
	"testing"

	"github.com/stretchr/testify/require"
)

func TestFormatIDR(t *testing.T) {
	require.Equal(t, "Rp 0", FormatIDR(0))
	require.Equal(t, "Rp 5.000.000", FormatIDR(5_000_000))
	require.Equal(t, "Rp -1.250", FormatIDR(-1_250))
}
