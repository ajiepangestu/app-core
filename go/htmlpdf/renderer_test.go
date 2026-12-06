package htmlpdf

import (
	"context"
	"os"
	"strings"
	"testing"

	"github.com/stretchr/testify/require"
)

func TestRendererCanceledContextReturnsWrappedError(t *testing.T) {
	r := New("")
	require.NotNil(t, r)

	ctx, cancel := context.WithCancel(context.Background())
	cancel()

	_, err := r.Render(ctx, `<!doctype html><html><body><h1>Cancelled</h1></body></html>`)
	require.Error(t, err)
	require.Contains(t, err.Error(), "render HTML document as PDF")
}

func TestRendererWithInstalledBrowser(t *testing.T) {
	executablePath := os.Getenv("TEST_PDF_CHROME_PATH")
	if executablePath == "" {
		t.Skip("set TEST_PDF_CHROME_PATH to run the browser integration test")
	}

	pdf, err := New(executablePath).Render(
		context.Background(),
		`<!doctype html><html><body><h1>King Mobilindo</h1></body></html>`,
	)

	require.NoError(t, err)
	require.True(t, strings.HasPrefix(string(pdf), "%PDF-"))
}
