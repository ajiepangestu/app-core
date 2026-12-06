package htmlpdf

import (
	"context"
	"fmt"
	"time"

	"github.com/chromedp/cdproto/page"
	"github.com/chromedp/chromedp"
)

const renderTimeout = 30 * time.Second
const maxConcurrentRenders = 2

// Renderer converts a complete HTML document to PDF.
type Renderer interface {
	Render(ctx context.Context, document string) ([]byte, error)
}

type renderer struct {
	executablePath string
	slots          chan struct{}
}

func New(executablePath string) Renderer {
	return &renderer{
		executablePath: executablePath,
		slots:          make(chan struct{}, maxConcurrentRenders),
	}
}

func (r *renderer) Render(ctx context.Context, document string) ([]byte, error) {
	ctx, cancel := context.WithTimeout(ctx, renderTimeout)
	defer cancel()

	select {
	case r.slots <- struct{}{}:
		defer func() { <-r.slots }()
	case <-ctx.Done():
		return nil, fmt.Errorf("render HTML document as PDF: %w", ctx.Err())
	}

	options := append([]chromedp.ExecAllocatorOption{}, chromedp.DefaultExecAllocatorOptions[:]...)
	options = append(options,
		chromedp.Flag("disable-dev-shm-usage", true),
		chromedp.Flag("disable-gpu", true),
		chromedp.Flag("disable-crash-reporter", true),
		chromedp.Flag("no-sandbox", true),
		chromedp.Env(
			"HOME=/tmp",
			"XDG_CONFIG_HOME=/tmp/chromium-config",
			"XDG_CACHE_HOME=/tmp/chromium-cache",
		),
	)
	if r.executablePath != "" {
		options = append(options, chromedp.ExecPath(r.executablePath))
	}

	allocatorContext, cancelAllocator := chromedp.NewExecAllocator(ctx, options...)
	defer cancelAllocator()
	browserContext, cancelBrowser := chromedp.NewContext(allocatorContext)
	defer cancelBrowser()

	var result []byte
	err := chromedp.Run(
		browserContext,
		chromedp.Navigate("about:blank"),
		chromedp.ActionFunc(func(ctx context.Context) error {
			frameTree, err := page.GetFrameTree().Do(ctx)
			if err != nil {
				return err
			}
			return page.SetDocumentContent(frameTree.Frame.ID, document).Do(ctx)
		}),
		chromedp.WaitReady("body", chromedp.ByQuery),
		chromedp.ActionFunc(func(ctx context.Context) error {
			pdf, _, err := page.PrintToPDF().
				WithPrintBackground(true).
				WithPreferCSSPageSize(true).
				Do(ctx)
			result = pdf
			return err
		}),
	)
	if err != nil {
		return nil, fmt.Errorf("render HTML document as PDF: %w", err)
	}
	if len(result) == 0 {
		return nil, fmt.Errorf("render HTML document as PDF: empty output")
	}
	return result, nil
}
