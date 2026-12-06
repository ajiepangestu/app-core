package rbac

import (
	"encoding/json"
	"fmt"
	"os"
	"strings"

	"github.com/gofiber/fiber/v3"

	"github.com/ajiepangestu/app-core/go/authjwt"
	"github.com/ajiepangestu/app-core/go/problem"
)

// Config represents the JSON-serializable RBAC policy per application.
type Config struct {
	DefaultFallbackRole string                `json:"defaultFallbackRole"`
	SuperuserBypass     bool                  `json:"superuserBypass"`
	Roles               map[string]RoleConfig `json:"roles"`
}

// RoleConfig defines aliases and module->actions permissions for a canonical role.
type RoleConfig struct {
	Aliases     []string            `json:"aliases"`
	Permissions map[string][]string `json:"permissions"`
}

// Policy holds a compiled, immutable lookup table for role resolution and permission checks.
type Policy struct {
	fallbackRole string
	aliases      map[string]string
	permissions  map[string]map[string]map[string]struct{}
}

// LoadFromFile reads and compiles an RBAC policy from a JSON file path.
func LoadFromFile(path string) (*Policy, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("read rbac config %s: %w", path, err)
	}
	return LoadFromBytes(data)
}

// LoadFromBytes parses and compiles an RBAC policy from raw JSON bytes.
func LoadFromBytes(data []byte) (*Policy, error) {
	var cfg Config
	if err := json.Unmarshal(data, &cfg); err != nil {
		return nil, fmt.Errorf("parse rbac config: %w", err)
	}
	return NewPolicy(cfg)
}

// NewPolicy validates and compiles a Config into an immutable Policy.
func NewPolicy(cfg Config) (*Policy, error) {
	if cfg.SuperuserBypass {
		return nil, fmt.Errorf("rbac: superuserBypass must remain false; keep is_superuser isolated from business roles")
	}

	fallback := strings.ToLower(strings.TrimSpace(cfg.DefaultFallbackRole))
	if fallback == "" {
		fallback = "guest"
	}

	aliases := make(map[string]string)
	permissions := make(map[string]map[string]map[string]struct{})

	for rawName, roleCfg := range cfg.Roles {
		canonical := strings.ToLower(strings.TrimSpace(rawName))
		if canonical == "" {
			continue
		}
		aliases[canonical] = canonical
		for _, alias := range roleCfg.Aliases {
			normAlias := strings.ToLower(strings.TrimSpace(alias))
			if normAlias != "" {
				aliases[normAlias] = canonical
			}
		}

		modMap := make(map[string]map[string]struct{}, len(roleCfg.Permissions))
		for rawMod, actions := range roleCfg.Permissions {
			mod := strings.ToLower(strings.TrimSpace(rawMod))
			if mod == "" {
				continue
			}
			actSet := make(map[string]struct{}, len(actions))
			for _, act := range actions {
				normAct := strings.ToLower(strings.TrimSpace(act))
				if normAct != "" {
					actSet[normAct] = struct{}{}
				}
			}
			modMap[mod] = actSet
		}
		permissions[canonical] = modMap
	}

	if _, ok := permissions[fallback]; !ok {
		permissions[fallback] = map[string]map[string]struct{}{}
	}
	aliases[fallback] = fallback

	return &Policy{
		fallbackRole: fallback,
		aliases:      aliases,
		permissions:  permissions,
	}, nil
}

// ResolveRole normalizes a raw role string or alias to a canonical role, falling back to guest.
func (p *Policy) ResolveRole(raw string) string {
	if p == nil {
		return "guest"
	}
	norm := strings.ToLower(strings.TrimSpace(raw))
	if canonical, ok := p.aliases[norm]; ok {
		return canonical
	}
	return p.fallbackRole
}

// HasPermission reports whether the given role (or alias) is granted action on module.
func (p *Policy) HasPermission(rawRole, module, action string) bool {
	if p == nil {
		return false
	}
	canonical := p.ResolveRole(rawRole)
	modMap, ok := p.permissions[canonical]
	if !ok {
		return false
	}
	actSet, ok := modMap[strings.ToLower(strings.TrimSpace(module))]
	if !ok {
		return false
	}
	_, allowed := actSet[strings.ToLower(strings.TrimSpace(action))]
	return allowed
}

// RequirePermission enforces module+action access using the authenticated user's role.
func RequirePermission(policy *Policy, module, action string) fiber.Handler {
	return func(c fiber.Ctx) error {
		if policy == nil || !policy.HasPermission(authjwt.Role(c), module, action) {
			return problem.New("auth.forbidden", "You do not have permission to perform this action.")
		}
		return c.Next()
	}
}

// NormalizeRole returns a canonical role if value matches an allowed role or alias.
func NormalizeRole(value string, allowed []string, aliases map[string]string) (string, bool) {
	norm := strings.ToLower(strings.TrimSpace(value))
	if norm == "" {
		return "", false
	}
	if canonical, ok := aliases[norm]; ok {
		norm = strings.ToLower(strings.TrimSpace(canonical))
	}
	for _, role := range allowed {
		if strings.ToLower(strings.TrimSpace(role)) == norm {
			return norm, true
		}
	}
	return "", false
}

// NormalizeRoleOrDefault applies defaultValue when value is empty or whitespace.
func NormalizeRoleOrDefault(value, defaultValue string, allowed []string, aliases map[string]string) (string, bool) {
	if strings.TrimSpace(value) == "" {
		return NormalizeRole(defaultValue, allowed, aliases)
	}
	return NormalizeRole(value, allowed, aliases)
}
