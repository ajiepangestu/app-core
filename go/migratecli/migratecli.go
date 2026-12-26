package migratecli

import (
	"context"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/golang-migrate/migrate/v4"
	_ "github.com/golang-migrate/migrate/v4/database/postgres"
	_ "github.com/golang-migrate/migrate/v4/source/file"
	"gorm.io/gorm"
)

// Options configures shared migration and connectivity CLI operations.
type Options struct {
	DatabaseURL   string
	MigrationsDir string
	Out           io.Writer
}

// CheckDB pings the underlying SQL database and optionally verifies required tables exist.
func CheckDB(ctx context.Context, db *gorm.DB, requiredTables ...string) error {
	if db == nil {
		return errors.New("database connection is required")
	}
	sqlDB, err := db.DB()
	if err != nil {
		return fmt.Errorf("get sql database: %w", err)
	}
	pingCtx, cancel := context.WithTimeout(ctx, 3*time.Second)
	defer cancel()
	if err := sqlDB.PingContext(pingCtx); err != nil {
		return fmt.Errorf("database ping failed: %w", err)
	}
	for _, table := range requiredTables {
		if !db.Migrator().HasTable(table) {
			return fmt.Errorf("required table %q does not exist", table)
		}
	}
	return nil
}

// RunMigrate executes up, down, status/version, or force against a file-based migrations directory.
func RunMigrate(opts Options, args []string) error {
	out := opts.Out
	if out == nil {
		out = os.Stdout
	}
	dir := strings.TrimSpace(opts.MigrationsDir)
	if dir == "" {
		dir = "migrations"
	}
	if _, err := os.Stat(dir); err != nil {
		return fmt.Errorf("migrations directory not found: %w", err)
	}
	if len(args) == 0 {
		return errors.New("usage: manage migrate up|down|status|version|force")
	}

	m, err := migrate.New("file://"+filepath.ToSlash(dir), opts.DatabaseURL)
	if err != nil {
		return fmt.Errorf("initialize migrations: %w", err)
	}
	defer func() {
		_, _ = m.Close()
	}()

	switch args[0] {
	case "up":
		err = m.Up()
		if errors.Is(err, migrate.ErrNoChange) {
			fmt.Fprintln(out, "No migrations to apply.")
			return nil
		}
		if err != nil {
			return fmt.Errorf("apply migrations: %w", err)
		}
		fmt.Fprintln(out, "Application migrations applied.")
		return nil
	case "down":
		err = m.Steps(-1)
		if errors.Is(err, migrate.ErrNoChange) {
			fmt.Fprintln(out, "No migration to roll back.")
			return nil
		}
		if err != nil {
			return fmt.Errorf("rollback migration: %w", err)
		}
		fmt.Fprintln(out, "Rolled back one application migration.")
		return nil
	case "status", "version":
		version, dirty, versionErr := m.Version()
		if errors.Is(versionErr, migrate.ErrNilVersion) {
			fmt.Fprintln(out, "Migration version: none")
			return nil
		}
		if versionErr != nil {
			return fmt.Errorf("read migration status: %w", versionErr)
		}
		fmt.Fprintf(out, "Migration version: %d (dirty=%t)\n", version, dirty)
		return nil
	case "force":
		if len(args) != 2 {
			return errors.New("usage: manage migrate force <version>")
		}
		version, parseErr := strconv.Atoi(args[1])
		if parseErr != nil {
			return fmt.Errorf("invalid migration version: %w", parseErr)
		}
		if err := m.Force(version); err != nil {
			return fmt.Errorf("force migration version: %w", err)
		}
		fmt.Fprintf(out, "Migration version forced to %d.\n", version)
		return nil
	default:
		return fmt.Errorf("unknown migrate action %q", args[0])
	}
}

// MakeMigrations scaffolds sequential .up.sql and .down.sql files in MigrationsDir.
func MakeMigrations(opts Options, args []string) error {
	out := opts.Out
	if out == nil {
		out = os.Stdout
	}
	if len(args) != 1 {
		return errors.New("usage: manage makemigrations <name>")
	}
	name := SanitizeMigrationName(args[0])
	if name == "" {
		return errors.New("migration name must contain letters or numbers")
	}
	dir := strings.TrimSpace(opts.MigrationsDir)
	if dir == "" {
		dir = "migrations"
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return fmt.Errorf("create migrations directory: %w", err)
	}

	entries, err := filepath.Glob(filepath.Join(dir, "*.up.sql"))
	if err != nil {
		return fmt.Errorf("scan migrations: %w", err)
	}
	maxVersion := 0
	for _, p := range entries {
		base := filepath.Base(p)
		prefix, _, ok := strings.Cut(base, "_")
		if !ok {
			continue
		}
		if version, parseErr := strconv.Atoi(prefix); parseErr == nil && version > maxVersion {
			maxVersion = version
		}
	}
	version := maxVersion + 1
	upPath := filepath.Join(dir, fmt.Sprintf("%06d_%s.up.sql", version, name))
	downPath := filepath.Join(dir, fmt.Sprintf("%06d_%s.down.sql", version, name))
	if err := os.WriteFile(upPath, []byte("-- Write forward migration SQL here.\n"), 0o644); err != nil {
		return fmt.Errorf("create up migration: %w", err)
	}
	if err := os.WriteFile(downPath, []byte("-- Write rollback migration SQL here.\n"), 0o644); err != nil {
		_ = os.Remove(upPath)
		return fmt.Errorf("create down migration: %w", err)
	}
	fmt.Fprintf(out, "Created %s\nCreated %s\n", upPath, downPath)
	return nil
}

// SanitizeMigrationName normalizes a migration name into snake_case ASCII.
func SanitizeMigrationName(value string) string {
	value = strings.ToLower(strings.TrimSpace(value))
	var result []rune
	lastUnderscore := false
	for _, char := range value {
		valid := (char >= 'a' && char <= 'z') || (char >= '0' && char <= '9')
		if valid {
			result = append(result, char)
			lastUnderscore = false
		} else if !lastUnderscore && len(result) > 0 {
			result = append(result, '_')
			lastUnderscore = true
		}
	}
	return strings.Trim(string(result), "_")
}
