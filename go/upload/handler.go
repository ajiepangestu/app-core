package upload

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"image"
	_ "image/jpeg"
	_ "image/png"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/gofiber/fiber/v3"
	_ "golang.org/x/image/webp"

	"github.com/ajiepangestu/app-core/go/problem"
)

const RoutePath = "/api/uploads"

const MaxFileSize int64 = 9 * 1024 * 1024

var allowedTypes = map[string]string{
	"image/jpeg": ".jpg",
	"image/png":  ".png",
	"image/webp": ".webp",
}

type UploadResponse struct {
	URL      string `json:"url"`
	Filename string `json:"filename"`
	Size     int64  `json:"size"`
}

type Handler struct {
	mediaDir string
}

func NewHandler(mediaDir string) *Handler {
	if mediaDir == "" {
		mediaDir = "./media"
	}
	return &Handler{mediaDir: mediaDir}
}

// UploadFile godoc
// @Summary      Upload a validated image file
// @Tags         upload
// @Accept       multipart/form-data
// @Produce      json
// @Param        file formData file true "File to upload"
// @Success      201 {object} UploadResponse
// @Failure      400 {object} problem.Details "Validation Error / No File Uploaded"
// @Failure      401 {object} problem.Details "Unauthorized"
// @Failure      413 {object} problem.Details "File Too Large"
// @Failure      415 {object} problem.Details "Unsupported Media Type"
// @Failure      500 {object} problem.Details "Internal Server Error"
// @Security     BearerAuth
// @Router       /api/uploads [post]
func (h *Handler) UploadFile(c fiber.Ctx) error {
	file, err := c.FormFile("file")
	if err != nil {
		return problem.Wrap("upload.missing_file", "No file provided under key 'file'.", err)
	}
	if file.Size <= 0 || file.Size > MaxFileSize {
		return problem.New("upload.too_large", "Uploaded file must be between 1 byte and 9 MiB.")
	}

	source, err := file.Open()
	if err != nil {
		return problem.Wrap("upload.save_failed", "Failed to read uploaded file.", err)
	}
	defer source.Close()
	header := make([]byte, 512)
	readBytes, readErr := source.Read(header)
	if readErr != nil && readErr != io.EOF {
		return problem.Wrap("upload.save_failed", "Failed to inspect uploaded file.", readErr)
	}
	detectedType := http.DetectContentType(header[:readBytes])
	canonicalExtension, allowed := allowedTypes[detectedType]
	providedExtension := strings.ToLower(filepath.Ext(file.Filename))
	if !allowed || !extensionMatchesType(providedExtension, detectedType) {
		return problem.New("upload.unsupported_type", "Only JPEG, PNG, and WebP files with matching content are allowed.")
	}
	if _, err := source.Seek(0, io.SeekStart); err != nil {
		return problem.Wrap("upload.save_failed", "Failed to inspect uploaded file.", err)
	}
	_, decodedFormat, decodeErr := image.DecodeConfig(source)
	if decodeErr != nil || !decodedFormatMatchesType(decodedFormat, detectedType) {
		return problem.New("upload.unsupported_type", "Uploaded image content is invalid or does not match its file type.")
	}

	uploadDir := filepath.Join(h.mediaDir, "uploads")
	if err := os.MkdirAll(uploadDir, 0o755); err != nil {
		return problem.Wrap("upload.dir_failed", "Failed to create upload directory.", err)
	}

	randomName := make([]byte, 16)
	if _, err := rand.Read(randomName); err != nil {
		return problem.Wrap("upload.save_failed", "Failed to generate upload filename.", err)
	}
	uniqueName := hex.EncodeToString(randomName) + canonicalExtension

	dst := filepath.Join(uploadDir, uniqueName)
	if err := c.SaveFile(file, dst); err != nil {
		_ = os.Remove(dst)
		return problem.Wrap("upload.save_failed", "Failed to save uploaded file.", err)
	}

	relURL := fmt.Sprintf("/media/uploads/%s", uniqueName)
	return c.Status(fiber.StatusCreated).JSON(UploadResponse{
		URL:      relURL,
		Filename: uniqueName,
		Size:     file.Size,
	})
}

func extensionMatchesType(extension, contentType string) bool {
	if contentType == "image/jpeg" {
		return extension == ".jpg" || extension == ".jpeg"
	}
	return extension == allowedTypes[contentType]
}

func decodedFormatMatchesType(format, contentType string) bool {
	return (format == "jpeg" && contentType == "image/jpeg") ||
		(format == "png" && contentType == "image/png") ||
		(format == "webp" && contentType == "image/webp")
}

func RegisterRoutes(router fiber.Router, h *Handler) {
	router.Post("/uploads", h.UploadFile)
}
