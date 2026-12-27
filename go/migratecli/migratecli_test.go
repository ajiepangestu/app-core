package migratecli

import (
	"bytes"
	"context"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestSanitizeMigrationName(t *testing.T) {
	if got := SanitizeMigrationName("  Add User_Role! "); got != "add_user_role" {
		t.Fatalf("SanitizeMigrationName = %q, want add_user_role", got)
	}
	if got := SanitizeMigrationName("!!!"); got != "" {
		t.Fatalf("expected empty for punctuation-only, got %q", got)
	}
}

func TestMakeMigrationsSequential(t *testing.T) {
	dir := t.TempDir()
	var buf bytes.Buffer
	if err := MakeMigrations(Options{MigrationsDir: dir, Out: &buf}, []string{"init schema"}); err != nil {
		t.Fatalf("first MakeMigrations failed: %v", err)
	}
	if err := MakeMigrations(Options{MigrationsDir: dir, Out: &buf}, []string{"add index"}); err != nil {
		t.Fatalf("second MakeMigrations failed: %v", err)
	}
	for _, f := range []string{
		"000001_init_schema.up.sql",
		"000001_init_schema.down.sql",
		"000002_add_index.up.sql",
		"000002_add_index.down.sql",
	} {
		if _, err := os.Stat(filepath.Join(dir, f)); err != nil {
			t.Fatalf("expected %s to exist: %v", f, err)
		}
	}
	if !strings.Contains(buf.String(), "000002_add_index.up.sql") {
		t.Fatalf("unexpected output: %s", buf.String())
	}
}

func TestCheckDBNil(t *testing.T) {
	if err := CheckDB(context.Background(), nil); err == nil {
		t.Fatal("expected error for nil db")
	}
}
