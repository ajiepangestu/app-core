package response

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gofiber/fiber/v3"
	"github.com/stretchr/testify/require"
)

func TestResponseHelpers(t *testing.T) {
	app := fiber.New()

	app.Get("/ok", func(c fiber.Ctx) error {
		return OK(c, map[string]string{"id": "1"})
	})
	app.Post("/created", func(c fiber.Ctx) error {
		return Created(c, map[string]int{"id": 42})
	})
	app.Get("/paginated", func(c fiber.Ctx) error {
		return Paginated(c, []string{"a", "b"}, map[string]int{"total": 2})
	})
	app.Get("/message", func(c fiber.Ctx) error {
		return Message(c, "done")
	})
	app.Delete("/none", func(c fiber.Ctx) error {
		return NoContent(c)
	})

	t.Run("OK", func(t *testing.T) {
		resp, err := app.Test(httptest.NewRequest(http.MethodGet, "/ok", nil))
		require.NoError(t, err)
		require.Equal(t, http.StatusOK, resp.StatusCode)
		var body map[string]map[string]string
		require.NoError(t, json.NewDecoder(resp.Body).Decode(&body))
		require.Equal(t, "1", body["data"]["id"])
	})

	t.Run("Created", func(t *testing.T) {
		resp, err := app.Test(httptest.NewRequest(http.MethodPost, "/created", nil))
		require.NoError(t, err)
		require.Equal(t, http.StatusCreated, resp.StatusCode)
		var body map[string]map[string]int
		require.NoError(t, json.NewDecoder(resp.Body).Decode(&body))
		require.Equal(t, 42, body["data"]["id"])
	})

	t.Run("Paginated", func(t *testing.T) {
		resp, err := app.Test(httptest.NewRequest(http.MethodGet, "/paginated", nil))
		require.NoError(t, err)
		require.Equal(t, http.StatusOK, resp.StatusCode)
		var body struct {
			Data []string       `json:"data"`
			Meta map[string]int `json:"meta"`
		}
		require.NoError(t, json.NewDecoder(resp.Body).Decode(&body))
		require.Equal(t, []string{"a", "b"}, body.Data)
		require.Equal(t, 2, body.Meta["total"])
	})

	t.Run("Message", func(t *testing.T) {
		resp, err := app.Test(httptest.NewRequest(http.MethodGet, "/message", nil))
		require.NoError(t, err)
		require.Equal(t, http.StatusOK, resp.StatusCode)
		var body MessagePayload
		require.NoError(t, json.NewDecoder(resp.Body).Decode(&body))
		require.Equal(t, "done", body.Message)
	})

	t.Run("NoContent", func(t *testing.T) {
		resp, err := app.Test(httptest.NewRequest(http.MethodDelete, "/none", nil))
		require.NoError(t, err)
		require.Equal(t, http.StatusNoContent, resp.StatusCode)
	})
}
