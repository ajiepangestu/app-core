package query

import (
	"math"
	"net/http/httptest"
	"testing"

	"github.com/gofiber/fiber/v3"
)

func TestParsePagination(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name      string
		query     string
		wantPage  int
		wantLimit int
	}{
		{name: "defaults", wantPage: 1, wantLimit: DefaultPageSize},
		{name: "canonical", query: "?page_number=3&limit=40", wantPage: 3, wantLimit: 40},
		{name: "invalid defaults", query: "?page_number=nope&limit=-1", wantPage: 1, wantLimit: DefaultPageSize},
		{name: "limit capped", query: "?limit=1000", wantPage: 1, wantLimit: MaxPageSize},
		{name: "legacy aliases ignored", query: "?page=4&page_size=50", wantPage: 1, wantLimit: DefaultPageSize},
	}

	for _, test := range tests {
		test := test
		t.Run(test.name, func(t *testing.T) {
			t.Parallel()
			app := fiber.New()
			app.Get("/", func(c fiber.Ctx) error {
				page, limit := ParsePagination(c)
				if page != test.wantPage || limit != test.wantLimit {
					t.Fatalf(
						"ParsePagination() = (%d, %d), want (%d, %d)",
						page,
						limit,
						test.wantPage,
						test.wantLimit,
					)
				}
				return c.SendStatus(fiber.StatusOK)
			})

			response, err := app.Test(httptest.NewRequest(fiber.MethodGet, "/"+test.query, nil))
			if err != nil {
				t.Fatal(err)
			}
			if response.StatusCode != fiber.StatusOK {
				t.Fatalf("status = %d, want %d", response.StatusCode, fiber.StatusOK)
			}
		})
	}
}

func TestOffset(t *testing.T) {
	t.Parallel()

	if got := Offset(3, 20); got != 40 {
		t.Fatalf("Offset(3, 20) = %d, want 40", got)
	}
	if got := Offset(math.MaxInt, MaxPageSize); got != math.MaxInt {
		t.Fatalf("overflow-safe offset = %d, want %d", got, math.MaxInt)
	}
}
