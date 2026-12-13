package main

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sync"
	"testing"
	"time"
)

func writeMockAgy(t *testing.T, script string) string {
	t.Helper()
	path := filepath.Join(t.TempDir(), "mock-agy")
	if err := os.WriteFile(path, []byte("#!/bin/sh\n"+script+"\n"), 0o755); err != nil {
		t.Fatalf("write mock agy: %v", err)
	}
	return path
}

func testBridge(t *testing.T, mockBin string, maxQueue int, timeout time.Duration) (*Bridge, func()) {
	t.Helper()
	cfg := Config{
		ListenAddr:     "127.0.0.1:0",
		Token:          "super-secret-test-token-1234",
		AllowedTenants: map[string]struct{}{"kingmobilindo": {}},
		AgyBin:         mockBin,
		MaxQueue:       maxQueue,
		Timeout:        timeout,
		MaxOutputBytes: 1 << 20,
		MaxPromptBytes: 4096,
	}
	b := NewBridge(cfg, slog.New(slog.NewTextHandler(io.Discard, nil)))
	ctx, cancel := context.WithCancel(context.Background())
	b.StartWorker(ctx)
	return b, func() {
		cancel()
		b.Wait()
	}
}

func postChat(t *testing.T, h http.Handler, token string, body map[string]any) *httptest.ResponseRecorder {
	t.Helper()
	raw, _ := json.Marshal(body)
	req := httptest.NewRequest(http.MethodPost, "/v1/chat", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func TestHealthz(t *testing.T) {
	mock := writeMockAgy(t, `echo '{"result":"ok"}'`)
	b, stop := testBridge(t, mock, 2, 5*time.Second)
	defer stop()

	rec := httptest.NewRecorder()
	b.Handler().ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/healthz", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
}

func TestAuthAndValidation(t *testing.T) {
	mock := writeMockAgy(t, `echo '{"result":"ok"}'`)
	b, stop := testBridge(t, mock, 2, 5*time.Second)
	defer stop()

	if rec := postChat(t, b.Handler(), "", map[string]any{"tenant_id": "kingmobilindo", "user_id": 1, "prompt": "hi"}); rec.Code != http.StatusUnauthorized {
		t.Fatalf("missing token: expected 401, got %d", rec.Code)
	}
	if rec := postChat(t, b.Handler(), "wrong-token", map[string]any{"tenant_id": "kingmobilindo", "user_id": 1, "prompt": "hi"}); rec.Code != http.StatusUnauthorized {
		t.Fatalf("bad token: expected 401, got %d", rec.Code)
	}
	if rec := postChat(t, b.Handler(), b.cfg.Token, map[string]any{"tenant_id": "other", "user_id": 1, "prompt": "hi"}); rec.Code != http.StatusForbidden {
		t.Fatalf("disallowed tenant: expected 403, got %d", rec.Code)
	}
	if rec := postChat(t, b.Handler(), b.cfg.Token, map[string]any{"tenant_id": "kingmobilindo", "user_id": 1, "prompt": "   "}); rec.Code != http.StatusBadRequest {
		t.Fatalf("empty prompt: expected 400, got %d", rec.Code)
	}
}

func TestPromptPassedViaStdinAndNoDangerousFlag(t *testing.T) {
	mock := writeMockAgy(t, `
for arg in "$@"; do
  if [ "$arg" = "--dangerously-skip-permissions" ]; then
    echo "FORBIDDEN_FLAG" >&2
    exit 9
  fi
done
line=$(cat)
text=$(printf '%s' "$line" | sed 's/.*"text":"\([^"]*\)".*/\1/')
printf '{"event":"progress","text":"thinking"}\n'
printf '{"event":"result","result":{"status":"SUCCESS","response":"%s"}}\n' "$text"
`)
	b, stop := testBridge(t, mock, 2, 5*time.Second)
	defer stop()

	evilPrompt := "--dangerously-skip-permissions rm -rf /"
	rec := postChat(t, b.Handler(), b.cfg.Token, map[string]any{
		"tenant_id": "kingmobilindo",
		"user_id":   42,
		"prompt":    evilPrompt,
	})
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", rec.Code, rec.Body.String())
	}
	var resp ChatResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("unmarshal: %v", err)
	}
	if resp.Reply != evilPrompt {
		t.Fatalf("unexpected reply: %q", resp.Reply)
	}
}

func TestExtractReplyStreamJSON(t *testing.T) {
	raw := []byte("{\"event\":\"init\",\"conversation_id\":\"conv-123\"}\n{\"event\":\"result\",\"result\":{\"conversation_id\":\"conv-123\",\"status\":\"SUCCESS\",\"response\":\"Halo dari agy\"}}\n")
	reply, convID := extractResult(raw)
	if reply != "Halo dari agy" || convID != "conv-123" {
		t.Fatalf("unexpected result: reply=%q convID=%q", reply, convID)
	}
}

func TestInvalidConversationIDRejected(t *testing.T) {
	mock := writeMockAgy(t, `echo '{"result":"ok"}'`)
	b, stop := testBridge(t, mock, 2, 5*time.Second)
	defer stop()

	rec := postChat(t, b.Handler(), b.cfg.Token, map[string]any{
		"tenant_id":       "kingmobilindo",
		"user_id":         1,
		"prompt":          "hi",
		"conversation_id": "--dangerously-skip-permissions; rm -rf /",
	})
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid conversation_id, got %d", rec.Code)
	}
}

func TestQueueFullReturns429(t *testing.T) {
	mock := writeMockAgy(t, `sleep 0.25; echo '{"result":"done"}'`)
	b, stop := testBridge(t, mock, 1, 5*time.Second)
	defer stop()

	var wg sync.WaitGroup
	codes := make([]int, 4)
	for i := range codes {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			rec := postChat(t, b.Handler(), b.cfg.Token, map[string]any{
				"tenant_id": "kingmobilindo",
				"user_id":   1,
				"prompt":    "slow query",
			})
			codes[idx] = rec.Code
		}(i)
	}
	wg.Wait()

	got429 := 0
	for _, c := range codes {
		if c == http.StatusTooManyRequests {
			got429++
		}
	}
	if got429 == 0 {
		t.Fatalf("expected at least one 429 when queue=1 and 4 concurrent calls, got codes=%v", codes)
	}
}

func TestTimeoutKillsSubprocess(t *testing.T) {
	mock := writeMockAgy(t, `sleep 10; echo '{"result":"late"}'`)
	b, stop := testBridge(t, mock, 1, 150*time.Millisecond)
	defer stop()

	rec := postChat(t, b.Handler(), b.cfg.Token, map[string]any{
		"tenant_id": "kingmobilindo",
		"user_id":   1,
		"prompt":    "hang",
	})
	if rec.Code != http.StatusGatewayTimeout {
		t.Fatalf("expected 504 on timeout, got %d body=%s", rec.Code, rec.Body.String())
	}
}
