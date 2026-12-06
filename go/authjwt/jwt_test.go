package authjwt

import (
	"testing"
	"time"
)

func TestGeneratePairAssignsUniqueRefreshTokenIDs(t *testing.T) {
	manager := NewManager("test-secret-key-at-least-32-bytes", "test-issuer", 15*time.Minute, 720*time.Hour)
	first, err := manager.GeneratePair(42, "sales")
	if err != nil {
		t.Fatalf("first GeneratePair() error = %v", err)
	}
	second, err := manager.GeneratePair(42, "sales")
	if err != nil {
		t.Fatalf("second GeneratePair() error = %v", err)
	}
	if first.RefreshID == "" || second.RefreshID == "" || first.RefreshID == second.RefreshID {
		t.Fatalf("refresh IDs are not unique: %q and %q", first.RefreshID, second.RefreshID)
	}
	claims, err := manager.ParseRefresh(first.Refresh)
	if err != nil {
		t.Fatalf("ParseRefresh() error = %v", err)
	}
	if claims.ID != first.RefreshID {
		t.Fatalf("refresh claim ID = %q, want %q", claims.ID, first.RefreshID)
	}
}
