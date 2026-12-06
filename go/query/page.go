package query

import (
	"math"
	"strconv"

	"github.com/gofiber/fiber/v3"
)

const (
	DefaultPageSize = 20
	MaxPageSize     = 100
)

type Pagination struct {
	PageNumber int
	PageLimit  int
}

func (p Pagination) Offset() int {
	return Offset(p.PageNumber, p.PageLimit)
}

func (p Pagination) Limit() int {
	if p.PageLimit <= 0 {
		return DefaultPageSize
	}
	if p.PageLimit > MaxPageSize {
		return MaxPageSize
	}
	return p.PageLimit
}

func FromFiber(c fiber.Ctx) Pagination {
	page, limit := ParsePagination(c)
	return Pagination{
		PageNumber: page,
		PageLimit:  limit,
	}
}

type PageResponse[T any] struct {
	Data []T      `json:"data"`
	Meta ListMeta `json:"meta"`
}

func NewPageResponse[T any](items []T, hasMore bool, p Pagination) PageResponse[T] {
	if items == nil {
		items = []T{}
	}
	return PageResponse[T]{
		Data: items,
		Meta: ListMeta{
			Pagination: ListMetaPagination{
				Limit:      p.Limit(),
				PageNumber: p.PageNumber,
				HasMore:    hasMore,
			},
		},
	}
}

type ListMetaPagination struct {
	Limit      int  `json:"limit" example:"20"`
	PageNumber int  `json:"page_number" example:"1"`
	HasMore    bool `json:"has_more" example:"true"`
}

type ListMeta struct {
	Pagination ListMetaPagination `json:"pagination"`
}

type CountResponse struct {
	Total int64 `json:"total" example:"100"`
} // @name CountResponse

type CountEnvelope struct {
	Data CountResponse `json:"data"`
} // @name CountEnvelope

type ListResponse[T any] struct {
	Data []T      `json:"data"`
	Meta ListMeta `json:"meta"`
}

// ParsePagination extracts the canonical page_number and limit query parameters.
func ParsePagination(c fiber.Ctx) (page int, limit int) {
	limitStr := c.Query("limit", strconv.Itoa(DefaultPageSize))
	limit, _ = strconv.Atoi(limitStr)
	if limit <= 0 {
		limit = DefaultPageSize
	}
	if limit > MaxPageSize {
		limit = MaxPageSize
	}

	pageStr := c.Query("page_number", "1")
	page, _ = strconv.Atoi(pageStr)
	if page < 1 {
		page = 1
	}
	return page, limit
}

// Offset safely converts one-based page metadata to a zero-based database offset.
func Offset(page int, limit int) int {
	if page <= 1 {
		return 0
	}
	if limit <= 0 {
		limit = DefaultPageSize
	}
	if page-1 > math.MaxInt/limit {
		return math.MaxInt
	}
	return (page - 1) * limit
}

// JSONList returns the canonical paginated JSON response without running a COUNT query.
func JSONList[T any](c fiber.Ctx, items []T, hasMore bool, page int, limit int) error {
	if items == nil {
		items = []T{}
	}
	if limit <= 0 {
		limit = len(items)
		if limit == 0 {
			limit = DefaultPageSize
		}
	}
	if page <= 0 {
		page = 1
	}
	return c.JSON(fiber.Map{
		"data": items,
		"meta": fiber.Map{
			"pagination": fiber.Map{
				"limit":       limit,
				"page_number": page,
				"has_more":    hasMore,
			},
		},
	})
}

// JSONCount returns the canonical count JSON response.
func JSONCount(c fiber.Ctx, total int64) error {
	if total < 0 {
		total = 0
	}
	return c.JSON(CountEnvelope{
		Data: CountResponse{Total: total},
	})
}
