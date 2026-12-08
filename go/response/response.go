package response

import (
	"net/http"

	"github.com/gofiber/fiber/v3"
)

// Envelope wraps a single resource or slice response in a standard {"data": ...} JSON object.
type Envelope[T any] struct {
	Data T `json:"data"`
}

// PaginatedEnvelope wraps a paginated slice response in {"data": ..., "meta": ...}.
type PaginatedEnvelope[T any, M any] struct {
	Data T `json:"data"`
	Meta M `json:"meta"`
}

// MessagePayload is a standard {"message": ...} JSON response.
type MessagePayload struct {
	Message string `json:"message"`
}

// OK writes a 200 JSON response wrapped in Envelope[T].
func OK[T any](c fiber.Ctx, data T) error {
	return c.Status(http.StatusOK).JSON(Envelope[T]{Data: data})
}

// Created writes a 201 JSON response wrapped in Envelope[T].
func Created[T any](c fiber.Ctx, data T) error {
	return c.Status(http.StatusCreated).JSON(Envelope[T]{Data: data})
}

// Paginated writes a 200 JSON response wrapped in PaginatedEnvelope[T, M].
func Paginated[T any, M any](c fiber.Ctx, data T, meta M) error {
	return c.Status(http.StatusOK).JSON(PaginatedEnvelope[T, M]{Data: data, Meta: meta})
}

// Message writes a 200 JSON response containing {"message": message}.
func Message(c fiber.Ctx, message string) error {
	return c.Status(http.StatusOK).JSON(MessagePayload{Message: message})
}

// NoContent writes a 204 No Content response.
func NoContent(c fiber.Ctx) error {
	return c.SendStatus(http.StatusNoContent)
}
