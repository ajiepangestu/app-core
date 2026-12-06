package request

import (
	"errors"
	"io"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gofiber/fiber/v3"

	"github.com/ajiepangestu/app-core/go/problem"
)

func TestParamID(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name    string
		path    string
		want    uint
		wantErr bool
	}{
		{name: "valid", path: "/items/42", want: 42},
		{name: "zero", path: "/items/0", wantErr: true},
		{name: "negative", path: "/items/-1", wantErr: true},
		{name: "text", path: "/items/not-a-number", wantErr: true},
	}

	for _, test := range tests {
		test := test
		t.Run(test.name, func(t *testing.T) {
			t.Parallel()
			app := fiber.New()
			app.Get("/items/:id", func(c fiber.Ctx) error {
				id, err := ParamID(c, "id")
				if err != nil {
					var appErr *problem.AppError
					if !errors.As(err, &appErr) || appErr.Code != "query.invalid" {
						t.Fatalf("ParamID() error = %v, want query.invalid", err)
					}
					return c.SendStatus(fiber.StatusBadRequest)
				}
				if id != test.want {
					t.Fatalf("ParamID() = %d, want %d", id, test.want)
				}
				return c.SendStatus(fiber.StatusOK)
			})

			response, err := app.Test(httptest.NewRequest(fiber.MethodGet, test.path, nil))
			if err != nil {
				t.Fatal(err)
			}
			wantStatus := fiber.StatusOK
			if test.wantErr {
				wantStatus = fiber.StatusBadRequest
			}
			if response.StatusCode != wantStatus {
				t.Fatalf("status = %d, want %d", response.StatusCode, wantStatus)
			}
		})
	}
}

func TestBindOptionalBody(t *testing.T) {
	t.Parallel()

	app := fiber.New()
	app.Post("/", func(c fiber.Ctx) error {
		var input struct {
			Notes string `json:"notes"`
		}
		if err := BindOptionalBody(c, &input); err != nil {
			return fiber.NewError(fiber.StatusBadRequest)
		}
		return c.SendString(input.Notes)
	})

	tests := []struct {
		name       string
		body       string
		wantStatus int
		wantBody   string
	}{
		{name: "empty", wantStatus: fiber.StatusOK},
		{name: "valid", body: `{"notes":"approved"}`, wantStatus: fiber.StatusOK, wantBody: "approved"},
		{name: "malformed", body: `{"notes":`, wantStatus: fiber.StatusBadRequest},
	}

	for _, test := range tests {
		test := test
		t.Run(test.name, func(t *testing.T) {
			t.Parallel()
			request := httptest.NewRequest(fiber.MethodPost, "/", strings.NewReader(test.body))
			if test.body != "" {
				request.Header.Set("Content-Type", "application/json")
			}
			response, err := app.Test(request)
			if err != nil {
				t.Fatal(err)
			}
			if response.StatusCode != test.wantStatus {
				t.Fatalf("status = %d, want %d", response.StatusCode, test.wantStatus)
			}
			if test.wantBody != "" {
				body, err := io.ReadAll(response.Body)
				if err != nil {
					t.Fatal(err)
				}
				if string(body) != test.wantBody {
					t.Fatalf("body = %q, want %q", body, test.wantBody)
				}
			}
		})
	}
}
