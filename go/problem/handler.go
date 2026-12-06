package problem

import (
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"strconv"

	"github.com/go-playground/validator/v10"
	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/requestid"
)

var catalog = map[string]Spec{
	"validation.failed":                          {"https://example.com/problems/validation-failed", "Validation Failed", http.StatusUnprocessableEntity},
	"auth.invalid_credentials":                   {"https://example.com/problems/invalid-credentials", "Invalid Credentials", http.StatusUnauthorized},
	"auth.invalid_token":                         {"https://example.com/problems/invalid-token", "Authentication Required", http.StatusUnauthorized},
	"auth.invalid_refresh_token":                 {"https://example.com/problems/invalid-refresh-token", "Refresh Token Invalid or Expired", http.StatusUnauthorized},
	"auth.refresh_conflict":                      {"https://example.com/problems/refresh-conflict", "Refresh Already In Progress", http.StatusConflict},
	"auth.forbidden":                             {"https://example.com/problems/forbidden", "Access Denied", http.StatusForbidden},
	"resource.not_found":                         {"https://example.com/problems/resource-not-found", "Resource Not Found", http.StatusNotFound},
	"resource.conflict":                          {"https://example.com/problems/resource-conflict", "Resource Conflict", http.StatusConflict},
	"service.unavailable":                        {"https://example.com/problems/service-unavailable", "Service Unavailable", http.StatusServiceUnavailable},
	"http.rate_limited":                          {"https://example.com/problems/rate-limited", "Too Many Requests", http.StatusTooManyRequests},
	"http.route_not_found":                       {"https://example.com/problems/route-not-found", "Route Not Found", http.StatusNotFound},
	"http.body_too_large":                        {"https://example.com/problems/body-too-large", "Request Body Too Large", http.StatusRequestEntityTooLarge},
	"http.request_timeout":                       {"https://example.com/problems/request-timeout", "Request Timeout", http.StatusGatewayTimeout},
	"http.request_canceled":                      {"https://example.com/problems/request-canceled", "Request Canceled", http.StatusRequestTimeout},
	"query.invalid":                              {"https://example.com/problems/invalid-query", "Invalid Query", http.StatusBadRequest},
	"query.invalid_sort":                         {"https://example.com/problems/invalid-sort", "Invalid Sort Field", http.StatusBadRequest},
	"request.invalid_body":                       {"https://example.com/problems/invalid-request-body", "Invalid Request Body", http.StatusBadRequest},
	"database.unavailable":                       {"https://example.com/problems/service-unavailable", "Database Unavailable", http.StatusServiceUnavailable},
	"database.conflict":                          {"https://example.com/problems/database-conflict", "Data Conflict", http.StatusConflict},
	"database.constraint_violation":              {"https://example.com/problems/constraint-violation", "Constraint Violation", http.StatusUnprocessableEntity},
	"media.storage_unavailable":                  {"https://example.com/problems/media-storage-unavailable", "Media Storage Unavailable", http.StatusServiceUnavailable},
	"customer.not_found":                         {"https://example.com/problems/customer-not-found", "Customer Not Found", http.StatusNotFound},
	"sales.transaction_not_found":                {"https://example.com/problems/transaction-not-found", "Sales Transaction Not Found", http.StatusNotFound},
	"sales.validation_error":                     {"https://example.com/problems/sales-validation-error", "Sales Validation Failed", http.StatusUnprocessableEntity},
	"sales.receipt_unavailable":                  {"https://example.com/problems/receipt-unavailable", "Receipt Unavailable", http.StatusBadRequest},
	"finance.invoice_not_found":                  {"https://example.com/problems/invoice-not-found", "Invoice Not Found", http.StatusNotFound},
	"user.not_found":                             {"https://example.com/problems/user-not-found", "User Not Found", http.StatusNotFound},
	"user.username_exists":                       {"https://example.com/problems/user-username-exists", "Username Already Exists", http.StatusConflict},
	"user.email_exists":                          {"https://example.com/problems/user-email-exists", "Email Already Exists", http.StatusConflict},
	"user.invalid_body":                          {"https://example.com/problems/user-invalid-body", "Invalid Request Payload", http.StatusBadRequest},
	"user.validation_failed":                     {"https://example.com/problems/user-validation-failed", "Validation Failed", http.StatusUnprocessableEntity},
	"user.invalid_role":                          {"https://example.com/problems/user-invalid-role", "Invalid User Role", http.StatusUnprocessableEntity},
	"user.delete_conflict":                       {"https://example.com/problems/user-delete-conflict", "User Still Referenced", http.StatusConflict},
	"master.payment_method_not_found":            {"https://example.com/problems/payment-method-not-found", "Payment Method Not Found", http.StatusNotFound},
	"upload.missing_file":                        {"https://example.com/problems/upload-missing-file", "Upload File Missing", http.StatusBadRequest},
	"upload.too_large":                           {"https://example.com/problems/upload-too-large", "Upload Too Large", http.StatusRequestEntityTooLarge},
	"upload.unsupported_type":                    {"https://example.com/problems/upload-unsupported-type", "Unsupported Upload Type", http.StatusUnsupportedMediaType},
	"upload.dir_failed":                          {"https://example.com/problems/upload-storage-unavailable", "Upload Storage Unavailable", http.StatusInternalServerError},
	"upload.save_failed":                         {"https://example.com/problems/upload-save-failed", "Upload Failed", http.StatusInternalServerError},
}

// RegisterCatalog registers or overrides application-specific problem specs at startup.
func RegisterCatalog(entries map[string]Spec) {
	for code, spec := range entries {
		catalog[code] = spec
	}
}

func NewHandler(logger *slog.Logger) fiber.ErrorHandler {
	return func(c fiber.Ctx, err error) error {
		details := fromError(err)
		details.Instance = c.OriginalURL()
		details.TraceID = requestid.FromContext(c)

		if details.Status >= 500 {
			logger.Error("request failed",
				"error", err,
				"trace_id", details.TraceID,
				"method", c.Method(),
				"path", c.Path(),
			)
		}

		if details.Status == http.StatusUnauthorized {
			c.Set("WWW-Authenticate", `Bearer realm="erp-api"`)
		}
		body, marshalErr := json.Marshal(details)
		if marshalErr != nil {
			logger.Error("marshal problem response", "error", marshalErr, "trace_id", details.TraceID)
			details = internalDetails()
			details.Instance = c.OriginalURL()
			details.TraceID = requestid.FromContext(c)
			body, marshalErr = json.Marshal(details)
			if marshalErr != nil {
				return marshalErr
			}
		}
		c.Set(fiber.HeaderContentType, "application/problem+json")
		return c.Status(details.Status).Send(body)
	}
}

// Status returns the HTTP status that the global error handler will emit.
func Status(err error) int {
	return fromError(err).Status
}

// Code returns the problem code that the global error handler will emit.
func Code(err error) string {
	if err == nil {
		return ""
	}
	return fromError(err).Code
}

func fromError(err error) Details {
	var appErr *AppError
	if errors.As(err, &appErr) {
		spec, ok := catalog[appErr.Code]
		if ok {
			return Details{
				Type: spec.Type, Title: spec.Title, Status: spec.Status,
				Detail: appErr.Detail, Code: appErr.Code, InvalidParams: appErr.InvalidParams,
			}
		}
		slog.Error("unregistered problem code — add code to catalog in problem/handler.go", "code", appErr.Code)
		return internalDetails()
	}

	var validationErrors validator.ValidationErrors
	if errors.As(err, &validationErrors) {
		violations := make([]FieldViolation, 0, len(validationErrors))
		for _, item := range validationErrors {
			fieldName := jsonFieldName(item)
			violations = append(violations, FieldViolation{
				Field:   fieldName,
				Pointer: "#/" + fieldName,
				Detail:  validationMessage(item),
				Code:    item.Tag(),
			})
		}
		spec := catalog["validation.failed"]
		return Details{
			Type: spec.Type, Title: spec.Title, Status: spec.Status,
			Detail:        "One or more request fields failed validation.",
			Code:          "validation.failed",
			InvalidParams: violations,
		}
	}

	var syntaxError *json.SyntaxError
	var typeError *json.UnmarshalTypeError
	var numberError *strconv.NumError
	if errors.As(err, &syntaxError) || errors.As(err, &typeError) || errors.As(err, &numberError) ||
		errors.Is(err, io.EOF) || errors.Is(err, io.ErrUnexpectedEOF) {
		spec := catalog["request.invalid_body"]
		return Details{
			Type: spec.Type, Title: spec.Title, Status: spec.Status,
			Detail: "The request body or query contains malformed data.", Code: "request.invalid_body",
		}
	}

	var fiberErr *fiber.Error
	if errors.As(err, &fiberErr) {
		statusText := http.StatusText(fiberErr.Code)
		if statusText == "" {
			statusText = "HTTP Error"
		}
		return Details{
			Type:   "https://example.com/problems/http-error",
			Title:  statusText,
			Status: fiberErr.Code,
			Detail: statusText + ".",
			Code:   "http.error",
		}
	}

	return internalDetails()
}

func internalDetails() Details {
	return Details{
		Type:   "https://example.com/problems/internal-error",
		Title:  "Internal Server Error",
		Status: http.StatusInternalServerError,
		Detail: "An unexpected internal server error occurred.",
		Code:   "internal.error",
	}
}

func jsonFieldName(field validator.FieldError) string {
	return field.Field()
}

func validationMessage(field validator.FieldError) string {
	switch field.Tag() {
	case "required":
		return "is required"
	case "email":
		return "must be a valid email address"
	case "gt":
		return "must be greater than " + field.Param()
	case "gte":
		return "must be greater than or equal to " + field.Param()
	case "min":
		return "must contain at least " + field.Param() + " item(s) or character(s)"
	default:
		return "is invalid"
	}
}
