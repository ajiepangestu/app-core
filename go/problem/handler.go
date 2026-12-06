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
	"validation.failed":                          {"https://kingmobilindo.com/problems/validation-failed", "Validation Failed", http.StatusUnprocessableEntity},
	"auth.invalid_credentials":                   {"https://kingmobilindo.com/problems/invalid-credentials", "Invalid Credentials", http.StatusUnauthorized},
	"auth.invalid_token":                         {"https://kingmobilindo.com/problems/invalid-token", "Authentication Required", http.StatusUnauthorized},
	"auth.invalid_refresh_token":                 {"https://kingmobilindo.com/problems/invalid-refresh-token", "Refresh Token Invalid or Expired", http.StatusUnauthorized},
	"auth.refresh_conflict":                      {"https://kingmobilindo.com/problems/refresh-conflict", "Refresh Already In Progress", http.StatusConflict},
	"auth.forbidden":                             {"https://kingmobilindo.com/problems/forbidden", "Access Denied", http.StatusForbidden},
	"resource.not_found":                         {"https://kingmobilindo.com/problems/resource-not-found", "Resource Not Found", http.StatusNotFound},
	"resource.conflict":                          {"https://kingmobilindo.com/problems/resource-conflict", "Resource Conflict", http.StatusConflict},
	"service.unavailable":                        {"https://kingmobilindo.com/problems/service-unavailable", "Service Unavailable", http.StatusServiceUnavailable},
	"http.rate_limited":                          {"https://kingmobilindo.com/problems/rate-limited", "Too Many Requests", http.StatusTooManyRequests},
	"http.route_not_found":                       {"https://kingmobilindo.com/problems/route-not-found", "Route Not Found", http.StatusNotFound},
	"http.body_too_large":                        {"https://kingmobilindo.com/problems/body-too-large", "Request Body Too Large", http.StatusRequestEntityTooLarge},
	"http.request_timeout":                       {"https://kingmobilindo.com/problems/request-timeout", "Request Timeout", http.StatusGatewayTimeout},
	"http.request_canceled":                      {"https://kingmobilindo.com/problems/request-canceled", "Request Canceled", http.StatusRequestTimeout},
	"query.invalid":                              {"https://kingmobilindo.com/problems/invalid-query", "Invalid Query", http.StatusBadRequest},
	"query.invalid_sort":                         {"https://kingmobilindo.com/problems/invalid-sort", "Invalid Sort Field", http.StatusBadRequest},
	"request.invalid_body":                       {"https://kingmobilindo.com/problems/invalid-request-body", "Invalid Request Body", http.StatusBadRequest},
	"database.unavailable":                       {"https://kingmobilindo.com/problems/service-unavailable", "Database Unavailable", http.StatusServiceUnavailable},
	"database.conflict":                          {"https://kingmobilindo.com/problems/database-conflict", "Data Conflict", http.StatusConflict},
	"database.constraint_violation":              {"https://kingmobilindo.com/problems/constraint-violation", "Constraint Violation", http.StatusUnprocessableEntity},
	"media.storage_unavailable":                  {"https://kingmobilindo.com/problems/media-storage-unavailable", "Media Storage Unavailable", http.StatusServiceUnavailable},
	"stock_unit.not_found":                       {"https://kingmobilindo.com/problems/stock-unit-not-found", "Stock Unit Not Found", http.StatusNotFound},
	"stock_unit.expense_not_found":               {"https://kingmobilindo.com/problems/stock-unit-expense-not-found", "Stock Unit Expense Not Found", http.StatusNotFound},
	"stock_unit.invalid_financing":               {"https://kingmobilindo.com/problems/invalid-stock-financing", "Invalid Stock Financing", http.StatusUnprocessableEntity},
	"stock_unit.has_sales_transactions":          {"https://kingmobilindo.com/problems/stock-unit-has-sales-transactions", "Stock Unit Has Sales Transactions", http.StatusConflict},
	"customer.not_found":                         {"https://kingmobilindo.com/problems/customer-not-found", "Customer Not Found", http.StatusNotFound},
	"sales.transaction_not_found":                {"https://kingmobilindo.com/problems/transaction-not-found", "Sales Transaction Not Found", http.StatusNotFound},
	"sales.validation_error":                     {"https://kingmobilindo.com/problems/sales-validation-error", "Sales Validation Failed", http.StatusUnprocessableEntity},
	"sales.receipt_unavailable":                  {"https://kingmobilindo.com/problems/receipt-unavailable", "Receipt Unavailable", http.StatusBadRequest},
	"sales.forbidden_owner":                      {"https://kingmobilindo.com/problems/sales-forbidden-owner", "Forbidden Stock Unit Owner", http.StatusForbidden},
	"finance.invoice_not_found":                  {"https://kingmobilindo.com/problems/invoice-not-found", "Invoice Not Found", http.StatusNotFound},
	"user.not_found":                             {"https://kingmobilindo.com/problems/user-not-found", "User Not Found", http.StatusNotFound},
	"user.username_exists":                       {"https://kingmobilindo.com/problems/user-username-exists", "Username Already Exists", http.StatusConflict},
	"user.email_exists":                          {"https://kingmobilindo.com/problems/user-email-exists", "Email Already Exists", http.StatusConflict},
	"user.invalid_body":                          {"https://kingmobilindo.com/problems/user-invalid-body", "Invalid Request Payload", http.StatusBadRequest},
	"user.validation_failed":                     {"https://kingmobilindo.com/problems/user-validation-failed", "Validation Failed", http.StatusUnprocessableEntity},
	"user.invalid_role":                          {"https://kingmobilindo.com/problems/user-invalid-role", "Invalid User Role", http.StatusUnprocessableEntity},
	"user.delete_conflict":                       {"https://kingmobilindo.com/problems/user-delete-conflict", "User Still Referenced", http.StatusConflict},
	"master.brand_not_found":                     {"https://kingmobilindo.com/problems/brand-not-found", "Brand Not Found", http.StatusNotFound},
	"master.expense_vendor_not_found":            {"https://kingmobilindo.com/problems/expense-vendor-not-found", "Expense Vendor Not Found", http.StatusNotFound},
	"master.branch_not_found":                    {"https://kingmobilindo.com/problems/branch-not-found", "Branch Not Found", http.StatusNotFound},
	"master.financing_provider_not_found":        {"https://kingmobilindo.com/problems/financing-provider-not-found", "Financing Provider Not Found", http.StatusNotFound},
	"master.payment_method_not_found":            {"https://kingmobilindo.com/problems/payment-method-not-found", "Payment Method Not Found", http.StatusNotFound},
	"approval.config_not_found":                  {"https://kingmobilindo.com/problems/config-not-found", "Approval Config Not Found", http.StatusNotFound},
	"approval.request_not_found":                 {"https://kingmobilindo.com/problems/request-not-found", "Approval Request Not Found", http.StatusNotFound},
	"approval.forbidden":                         {"https://kingmobilindo.com/problems/approval-forbidden", "Approval Access Denied", http.StatusForbidden},
	"approval.invalid_revision_request":          {"https://kingmobilindo.com/problems/invalid-revision-approval", "Invalid Revision Approval", http.StatusUnprocessableEntity},
	"approval.request_already_processed":         {"https://kingmobilindo.com/problems/approval-already-processed", "Approval Already Processed", http.StatusConflict},
	"approval.invalid_action_type":               {"https://kingmobilindo.com/problems/invalid-approval-action", "Invalid Approval Action", http.StatusUnprocessableEntity},
	"approval.revision_requires_sales_workflow":  {"https://kingmobilindo.com/problems/revision-workflow-required", "Revision Workflow Required", http.StatusUnprocessableEntity},
	"approval.revision_service_unavailable":      {"https://kingmobilindo.com/problems/revision-service-unavailable", "Revision Service Unavailable", http.StatusServiceUnavailable},
	"approval.cancellation_service_unavailable":  {"https://kingmobilindo.com/problems/cancellation-service-unavailable", "Cancellation Service Unavailable", http.StatusServiceUnavailable},
	"approval.clearance_requires_sales_workflow": {"https://kingmobilindo.com/problems/clearance-workflow-required", "Clearance Workflow Required", http.StatusUnprocessableEntity},
	"approval.clearance_service_unavailable":     {"https://kingmobilindo.com/problems/clearance-service-unavailable", "Clearance Service Unavailable", http.StatusServiceUnavailable},
	"sales.invalid_changes_json":                 {"https://kingmobilindo.com/problems/invalid-revision-changes", "Invalid Revision Changes", http.StatusUnprocessableEntity},
	"sales.pending_revision_exists":              {"https://kingmobilindo.com/problems/pending-revision-exists", "Pending Revision Exists", http.StatusConflict},
	"sales.pending_clearance_exists":             {"https://kingmobilindo.com/problems/pending-clearance-exists", "Pending Clearance Exists", http.StatusConflict},
	"sales.revision_already_processed":           {"https://kingmobilindo.com/problems/revision-already-processed", "Revision Already Processed", http.StatusConflict},
	"sales.revision_not_found":                   {"https://kingmobilindo.com/problems/revision-not-found", "Sales Revision Not Found", http.StatusNotFound},
	"marketing.social_media_not_found":           {"https://kingmobilindo.com/problems/social-media-not-found", "Social Media Not Found", http.StatusNotFound},
	"marketing.social_media_in_use":              {"https://kingmobilindo.com/problems/social-media-in-use", "Social Media In Use", http.StatusConflict},
	"upload.missing_file":                        {"https://kingmobilindo.com/problems/upload-missing-file", "Upload File Missing", http.StatusBadRequest},
	"upload.too_large":                           {"https://kingmobilindo.com/problems/upload-too-large", "Upload Too Large", http.StatusRequestEntityTooLarge},
	"upload.unsupported_type":                    {"https://kingmobilindo.com/problems/upload-unsupported-type", "Unsupported Upload Type", http.StatusUnsupportedMediaType},
	"upload.dir_failed":                          {"https://kingmobilindo.com/problems/upload-storage-unavailable", "Upload Storage Unavailable", http.StatusInternalServerError},
	"upload.save_failed":                         {"https://kingmobilindo.com/problems/upload-save-failed", "Upload Failed", http.StatusInternalServerError},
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
			Type:   "https://kingmobilindo.com/problems/http-error",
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
		Type:   "https://kingmobilindo.com/problems/internal-error",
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
