#!/bin/bash
set -e

if [ "$#" -lt 2 ]; then
    echo "Usage: $0 MODULE_NAME MODULE_PATH [ROUTE_PATH]"
    echo "Example: $0 Product products"
    echo "Example (nested): $0 GoodsReceipt inventory/goodsreceipt goods-receipts"
    exit 1
fi

MODULE_NAME=$1
MODULE_REL_PATH=$2
ROUTE_PATH=${3:-$(basename "$MODULE_REL_PATH")}

TABLE_NAME=$(echo "$ROUTE_PATH" | tr '-' '_')

MODULE_PATH=$(grep -m 1 '^module' api/go.mod | awk '{print $2}')
if [ -z "$MODULE_PATH" ]; then
    echo "Error: Could not detect module path from api/go.mod"
    exit 1
fi

TARGET_DIR="api/internal/modules/$MODULE_REL_PATH"
mkdir -p "$TARGET_DIR/domain" "$TARGET_DIR/repository" "$TARGET_DIR/service" "$TARGET_DIR/transport/http"

cat << 'EOF' > "$TARGET_DIR/domain/model.go"
package domain

import "time"

type MODULE_NAME struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Name      string    `gorm:"size:150;not null" json:"name"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
} // @name MODULE_NAME

func (MODULE_NAME) TableName() string { return "<table_name>" }
EOF

cat << 'EOF' > "$TARGET_DIR/domain/model_test.go"
package domain

import "testing"

func TestTableName(t *testing.T) {
	if got := (MODULE_NAME{}).TableName(); got != "<table_name>" {
		t.Fatalf("expected table name %q, got %q", "<table_name>", got)
	}
}
EOF

cat << 'EOF' > "$TARGET_DIR/domain/ports.go"
package domain

import "context"

type MODULE_NAMEInput struct {
	Name string `json:"name" validate:"required"`
} // @name MODULE_NAMEInput

type Repository interface {
	List(ctx context.Context, search, order string, limit, offset int) ([]MODULE_NAME, int64, error)
	GetByID(ctx context.Context, id uint) (*MODULE_NAME, error)
	Create(ctx context.Context, item *MODULE_NAME) error
	Update(ctx context.Context, item *MODULE_NAME) error
	Delete(ctx context.Context, id uint) error
}

type Service interface {
	List(ctx context.Context, search, order string, limit, offset int) ([]MODULE_NAME, int64, error)
	GetByID(ctx context.Context, id uint) (*MODULE_NAME, error)
	Create(ctx context.Context, input *MODULE_NAMEInput) (*MODULE_NAME, error)
	Update(ctx context.Context, id uint, input *MODULE_NAMEInput) (*MODULE_NAME, error)
	Delete(ctx context.Context, id uint) error
}
EOF

cat << 'EOF' > "$TARGET_DIR/domain/ports_test.go"
package domain

import "testing"

func TestPortsCompile(t *testing.T) {
	var _ Repository
	var _ Service
}
EOF

cat << 'EOF' > "$TARGET_DIR/repository/repository.go"
package repository

import (
	"context"

	"gorm.io/gorm"
	"<module_path>/internal/modules/<module_rel_path>/domain"
)

type repository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) domain.Repository {
	return &repository{db: db}
}

func (r *repository) List(ctx context.Context, search, order string, limit, offset int) ([]domain.MODULE_NAME, int64, error) {
	var items []domain.MODULE_NAME
	var total int64
	q := r.db.WithContext(ctx).Model(&domain.MODULE_NAME{})
	if search != "" {
		q = q.Where("name ILIKE ?", "%"+search+"%")
	}
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if order != "" {
		q = q.Order(order)
	}
	if limit > 0 {
		q = q.Limit(limit).Offset(offset)
	}
	if err := q.Find(&items).Error; err != nil {
		return nil, 0, err
	}
	return items, total, nil
}

func (r *repository) GetByID(ctx context.Context, id uint) (*domain.MODULE_NAME, error) {
	var item domain.MODULE_NAME
	if err := r.db.WithContext(ctx).First(&item, id).Error; err != nil {
		return nil, err
	}
	return &item, nil
}

func (r *repository) Create(ctx context.Context, item *domain.MODULE_NAME) error {
	return r.db.WithContext(ctx).Create(item).Error
}

func (r *repository) Update(ctx context.Context, item *domain.MODULE_NAME) error {
	return r.db.WithContext(ctx).Save(item).Error
}

func (r *repository) Delete(ctx context.Context, id uint) error {
	return r.db.WithContext(ctx).Delete(&domain.MODULE_NAME{}, id).Error
}
EOF

cat << 'EOF' > "$TARGET_DIR/repository/repository_test.go"
package repository

import (
	"context"
	"testing"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"<module_path>/internal/modules/<module_rel_path>/domain"
)

func TestRepositoryDryRun(t *testing.T) {
	var _ domain.Repository = (*repository)(nil)
	db, err := gorm.Open(
		postgres.New(postgres.Config{DSN: "host=localhost user=test dbname=test", PreferSimpleProtocol: true}),
		&gorm.Config{DryRun: true, DisableAutomaticPing: true},
	)
	if err != nil {
		t.Fatal(err)
	}
	repo := NewRepository(db)
	if _, _, err := repo.List(context.Background(), "", "", 10, 0); err != nil {
		t.Fatalf("List dry-run failed: %v", err)
	}
}
EOF

cat << 'EOF' > "$TARGET_DIR/service/service.go"
package service

import (
	"context"

	"<module_path>/internal/modules/<module_rel_path>/domain"
)

type service struct {
	repo domain.Repository
}

func New(repo domain.Repository) domain.Service {
	return &service{repo: repo}
}

func (s *service) List(ctx context.Context, search, order string, limit, offset int) ([]domain.MODULE_NAME, int64, error) {
	return s.repo.List(ctx, search, order, limit, offset)
}

func (s *service) GetByID(ctx context.Context, id uint) (*domain.MODULE_NAME, error) {
	return s.repo.GetByID(ctx, id)
}

func (s *service) Create(ctx context.Context, input *domain.MODULE_NAMEInput) (*domain.MODULE_NAME, error) {
	item := &domain.MODULE_NAME{
		Name: input.Name,
	}
	if err := s.repo.Create(ctx, item); err != nil {
		return nil, err
	}
	return item, nil
}

func (s *service) Update(ctx context.Context, id uint, input *domain.MODULE_NAMEInput) (*domain.MODULE_NAME, error) {
	item, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	item.Name = input.Name
	if err := s.repo.Update(ctx, item); err != nil {
		return nil, err
	}
	return item, nil
}

func (s *service) Delete(ctx context.Context, id uint) error {
	return s.repo.Delete(ctx, id)
}
EOF

cat << 'EOF' > "$TARGET_DIR/service/service_test.go"
package service

import (
	"context"
	"testing"

	"<module_path>/internal/modules/<module_rel_path>/domain"
)

type stubRepo struct{}

func (r *stubRepo) List(ctx context.Context, search, order string, limit, offset int) ([]domain.MODULE_NAME, int64, error) {
	return nil, 0, nil
}
func (r *stubRepo) GetByID(ctx context.Context, id uint) (*domain.MODULE_NAME, error) {
	return &domain.MODULE_NAME{ID: id}, nil
}
func (r *stubRepo) Create(ctx context.Context, item *domain.MODULE_NAME) error { return nil }
func (r *stubRepo) Update(ctx context.Context, item *domain.MODULE_NAME) error { return nil }
func (r *stubRepo) Delete(ctx context.Context, id uint) error                  { return nil }

func TestServiceCRUD(t *testing.T) {
	svc := New(&stubRepo{})
	if _, err := svc.Create(context.Background(), &domain.MODULE_NAMEInput{Name: "Sample"}); err != nil {
		t.Fatalf("Create failed: %v", err)
	}
}
EOF

cat << 'EOF' > "$TARGET_DIR/transport/http/dto.go"
package httptransport

import "<module_path>/internal/modules/<module_rel_path>/domain"

type MODULE_NAMEInput = domain.MODULE_NAMEInput
EOF

cat << 'EOF' > "$TARGET_DIR/transport/http/dto_test.go"
package httptransport

import "testing"

func TestInput(t *testing.T) {
	input := MODULE_NAMEInput{Name: "Sample"}
	if input.Name != "Sample" {
		t.Fatalf("expected Sample, got %q", input.Name)
	}
}
EOF

cat << 'EOF' > "$TARGET_DIR/transport/http/response.go"
package httptransport

import (
	"time"

	"<module_path>/internal/modules/<module_rel_path>/domain"
)

type MODULE_NAMEResponse struct {
	ID        uint      `json:"id"`
	Name      string    `json:"name"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
} // @name MODULE_NAMEResponse

func ToMODULE_NAMEResponse(e domain.MODULE_NAME) MODULE_NAMEResponse {
	return MODULE_NAMEResponse{
		ID:        e.ID,
		Name:      e.Name,
		CreatedAt: e.CreatedAt,
		UpdatedAt: e.UpdatedAt,
	}
}
EOF

cat << 'EOF' > "$TARGET_DIR/transport/http/response_test.go"
package httptransport

import (
	"testing"

	"<module_path>/internal/modules/<module_rel_path>/domain"
)

func TestToResponse(t *testing.T) {
	resp := ToMODULE_NAMEResponse(domain.MODULE_NAME{ID: 1, Name: "Sample"})
	if resp.ID != 1 || resp.Name != "Sample" {
		t.Fatalf("unexpected response: %+v", resp)
	}
}
EOF

cat << 'EOF' > "$TARGET_DIR/transport/http/route.go"
package httptransport

import (
	"github.com/ajiepangestu/app-core/go/authjwt"
	"github.com/gofiber/fiber/v3"
	"<module_path>/internal/platform/role"
)

func RegisterRoutes(router fiber.Router, handler *Handler) {
	g := router.Group("/<route_path>")
	g.Get("", handler.List)
	g.Post("", authjwt.RequireRoles(role.Admin), handler.Create)
	g.Get("/:id", handler.GetByID)
	g.Put("/:id", authjwt.RequireRoles(role.Admin), handler.Update)
	g.Delete("/:id", authjwt.RequireRoles(role.Admin), handler.Delete)
}
EOF

cat << 'EOF' > "$TARGET_DIR/transport/http/route_test.go"
package httptransport

import (
	"testing"

	"github.com/gofiber/fiber/v3"
)

func TestRegisterRoutes(t *testing.T) {
	app := fiber.New()
	RegisterRoutes(app, &Handler{})
	if len(app.GetRoutes()) == 0 {
		t.Fatal("expected registered routes, got 0")
	}
}
EOF

cat << 'EOF' > "$TARGET_DIR/transport/http/handler.go"
package httptransport

import (
	"github.com/ajiepangestu/app-core/go/query"
	"github.com/ajiepangestu/app-core/go/request"
	"github.com/gofiber/fiber/v3"
	"<module_path>/internal/modules/<module_rel_path>/domain"
)

type Handler struct {
	service domain.Service
}

func NewHandler(service domain.Service) *Handler {
	return &Handler{service: service}
}

// @Summary List MODULE_NAME
// @Tags MODULE_ROUTE_PATH
// @Param page_number query int false "Page number"
// @Param limit query int false "Items per page"
// @Param search query string false "Search"
// @Param ordering query string false "Order"
// @Success 200 {object} map[string]interface{}
// @Router /api/MODULE_ROUTE_PATH [get]
func (h *Handler) List(c fiber.Ctx) error {
	page, limit := query.ParsePagination(c)
	search := c.Query("search")
	order := c.Query("ordering")
	items, _, err := h.service.List(c.Context(), search, order, limit, query.Offset(page, limit))
	if err != nil {
		return err
	}
	resps := make([]MODULE_NAMEResponse, 0, len(items))
	for _, item := range items {
		resps = append(resps, ToMODULE_NAMEResponse(item))
	}
	return c.JSON(fiber.Map{"data": resps})
}

func (h *Handler) GetByID(c fiber.Ctx) error {
	id, err := request.ParamID(c, "id")
	if err != nil {
		return err
	}
	item, err := h.service.GetByID(c.Context(), id)
	if err != nil {
		return err
	}
	return c.JSON(ToMODULE_NAMEResponse(*item))
}

func (h *Handler) Create(c fiber.Ctx) error {
	var input MODULE_NAMEInput
	if err := c.Bind().Body(&input); err != nil {
		return err
	}
	item, err := h.service.Create(c.Context(), &input)
	if err != nil {
		return err
	}
	return c.Status(fiber.StatusCreated).JSON(ToMODULE_NAMEResponse(*item))
}

func (h *Handler) Update(c fiber.Ctx) error {
	id, err := request.ParamID(c, "id")
	if err != nil {
		return err
	}
	var input MODULE_NAMEInput
	if err := c.Bind().Body(&input); err != nil {
		return err
	}
	item, err := h.service.Update(c.Context(), id, &input)
	if err != nil {
		return err
	}
	return c.JSON(ToMODULE_NAMEResponse(*item))
}

func (h *Handler) Delete(c fiber.Ctx) error {
	id, err := request.ParamID(c, "id")
	if err != nil {
		return err
	}
	if err := h.service.Delete(c.Context(), id); err != nil {
		return err
	}
	return c.SendStatus(fiber.StatusNoContent)
}
EOF

cat << 'EOF' > "$TARGET_DIR/transport/http/handler_test.go"
package httptransport

import (
	"context"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/ajiepangestu/app-core/go/problem"
	"github.com/ajiepangestu/app-core/go/validation"
	"github.com/gofiber/fiber/v3"
	"<module_path>/internal/modules/<module_rel_path>/domain"
)

type stubService struct{}

func (s *stubService) List(ctx context.Context, search, order string, limit, offset int) ([]domain.MODULE_NAME, int64, error) {
	return []domain.MODULE_NAME{{ID: 1, Name: "Sample"}}, 1, nil
}
func (s *stubService) GetByID(ctx context.Context, id uint) (*domain.MODULE_NAME, error) {
	return &domain.MODULE_NAME{ID: id, Name: "Sample"}, nil
}
func (s *stubService) Create(ctx context.Context, input *MODULE_NAMEInput) (*domain.MODULE_NAME, error) {
	return &domain.MODULE_NAME{ID: 1, Name: input.Name}, nil
}
func (s *stubService) Update(ctx context.Context, id uint, input *MODULE_NAMEInput) (*domain.MODULE_NAME, error) {
	return &domain.MODULE_NAME{ID: id, Name: input.Name}, nil
}
func (s *stubService) Delete(ctx context.Context, id uint) error { return nil }

func TestHandlerList(t *testing.T) {
	app := fiber.New(fiber.Config{
		StructValidator: validation.New(),
		ErrorHandler:    problem.NewHandler(slog.New(slog.NewTextHandler(io.Discard, nil))),
	})
	h := NewHandler(&stubService{})
	app.Get("/api/<route_path>", h.List)
	resp, err := app.Test(httptest.NewRequest(http.MethodGet, "/api/<route_path>", nil))
	if err != nil || resp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200, got %v (err=%v)", resp, err)
	}
}
EOF

find "$TARGET_DIR" -type f -name "*.go" -exec sed -i "s/MODULE_NAME/$MODULE_NAME/g" {} +
find "$TARGET_DIR" -type f -name "*.go" -exec sed -i "s/MODULE_ROUTE_PATH/$ROUTE_PATH/g" {} +
find "$TARGET_DIR" -type f -name "*.go" -exec sed -i "s|<route_path>|$ROUTE_PATH|g" {} +
find "$TARGET_DIR" -type f -name "*.go" -exec sed -i "s|<table_name>|$TABLE_NAME|g" {} +
find "$TARGET_DIR" -type f -name "*.go" -exec sed -i "s|<module_path>|$MODULE_PATH|g" {} +
find "$TARGET_DIR" -type f -name "*.go" -exec sed -i "s|<module_rel_path>|$MODULE_REL_PATH|g" {} +
gofmt -w "$TARGET_DIR"

echo "Module scaffolded at $TARGET_DIR"
