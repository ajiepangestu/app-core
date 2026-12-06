package database

import (
	"os"
	"testing"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

type paginationFixture struct {
	ID   uint
	Name string
}

func TestFindPagePostgres(t *testing.T) {
	databaseURL := os.Getenv("TEST_DATABASE_URL")
	if databaseURL == "" {
		t.Skip("TEST_DATABASE_URL is not configured")
	}

	db, err := gorm.Open(postgres.Open(databaseURL), &gorm.Config{})
	if err != nil {
		t.Fatal(err)
	}
	tx := db.Begin()
	if tx.Error != nil {
		t.Fatal(tx.Error)
	}
	defer tx.Rollback()

	if err := tx.Exec(`
		CREATE TEMP TABLE pagination_fixtures (
			id BIGSERIAL PRIMARY KEY,
			name TEXT NOT NULL
		) ON COMMIT DROP
	`).Error; err != nil {
		t.Fatal(err)
	}
	for _, name := range []string{"match-a", "match-b", "match-c", "match-d", "other"} {
		if err := tx.Exec("INSERT INTO pagination_fixtures (name) VALUES (?)", name).Error; err != nil {
			t.Fatal(err)
		}
	}

	var items []paginationFixture
	hasMore, err := FindPage(
		tx.Model(&paginationFixture{}).Where("name LIKE ?", "match-%"),
		&items,
		"id",
		2,
		1,
	)
	if err != nil {
		t.Fatal(err)
	}
	if !hasMore {
		t.Fatalf("hasMore = false, want true")
	}
	if len(items) != 2 || items[0].Name != "match-b" || items[1].Name != "match-c" {
		t.Fatalf("items = %#v", items)
	}

	var lastItems []paginationFixture
	hasMoreLast, err := FindPage(
		tx.Model(&paginationFixture{}).Where("name LIKE ?", "match-%"),
		&lastItems,
		"id",
		2,
		2,
	)
	if err != nil {
		t.Fatal(err)
	}
	if hasMoreLast {
		t.Fatalf("hasMoreLast = true, want false")
	}
	if len(lastItems) != 2 || lastItems[0].Name != "match-c" || lastItems[1].Name != "match-d" {
		t.Fatalf("lastItems = %#v", lastItems)
	}
}
