package rbac

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"sort"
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

// RoleConfig defines aliases, module->actions permissions, and optional module->scopes RLS rules for a canonical role.
type RoleConfig struct {
	Aliases     []string            `json:"aliases"`
	Permissions map[string][]string `json:"permissions"`
	Scopes      map[string][]string `json:"scopes,omitempty"`
}

// Policy holds a compiled, immutable lookup table for role resolution, permissions, and RLS scopes.
type Policy struct {
	fallbackRole string
	aliases      map[string]string
	permissions  map[string]map[string]map[string]struct{}
	scopes       map[string]map[string]map[string]struct{}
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
	scopes := make(map[string]map[string]map[string]struct{})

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

		permissions[canonical] = normalizeModuleBuckets(roleCfg.Permissions)
		if len(roleCfg.Scopes) > 0 {
			scopes[canonical] = normalizeModuleBuckets(roleCfg.Scopes)
		}
	}

	if _, ok := permissions[fallback]; !ok {
		permissions[fallback] = map[string]map[string]struct{}{}
	}
	aliases[fallback] = fallback

	return &Policy{
		fallbackRole: fallback,
		aliases:      aliases,
		permissions:  permissions,
		scopes:       scopes,
	}, nil
}

func normalizeModuleBuckets(raw map[string][]string) map[string]map[string]struct{} {
	modMap := make(map[string]map[string]struct{}, len(raw))
	for rawMod, entries := range raw {
		mod := strings.ToLower(strings.TrimSpace(rawMod))
		if mod == "" {
			continue
		}
		entrySet := make(map[string]struct{}, len(entries))
		for _, entry := range entries {
			norm := strings.ToLower(strings.TrimSpace(entry))
			if norm != "" {
				entrySet[norm] = struct{}{}
			}
		}
		modMap[mod] = entrySet
	}
	return modMap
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
	return p.hasBucketEntry(p.permissions, rawRole, module, action)
}

// HasScope reports whether the given role (or alias) has an RLS data scope rule on module.
func (p *Policy) HasScope(rawRole, module, scope string) bool {
	if p == nil {
		return false
	}
	return p.hasBucketEntry(p.scopes, rawRole, module, scope)
}

func (p *Policy) hasBucketEntry(buckets map[string]map[string]map[string]struct{}, rawRole, module, entry string) bool {
	canonical := p.ResolveRole(rawRole)
	modMap, ok := buckets[canonical]
	if !ok {
		return false
	}
	entrySet, ok := modMap[strings.ToLower(strings.TrimSpace(module))]
	if !ok {
		return false
	}
	_, allowed := entrySet[strings.ToLower(strings.TrimSpace(entry))]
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

// SuperuserChecker verifies whether a user ID holds superuser status.
type SuperuserChecker interface {
	IsSuperuser(ctx context.Context, userID uint) bool
}

// SuperuserCheckerFunc adapts a function to SuperuserChecker.
type SuperuserCheckerFunc func(ctx context.Context, userID uint) bool

func (f SuperuserCheckerFunc) IsSuperuser(ctx context.Context, userID uint) bool {
	return f(ctx, userID)
}

// RequireSuperuser enforces that the authenticated caller is a superuser.
func RequireSuperuser(checker SuperuserChecker) fiber.Handler {
	return func(c fiber.Ctx) error {
		userID := authjwt.UserID(c)
		if userID == 0 || checker == nil || !checker.IsSuperuser(c.Context(), userID) {
			return problem.New("auth.forbidden", "Superuser access is required.")
		}
		return c.Next()
	}
}

// RoleSnapshot describes a single role and its active permissions and RLS scopes per module.
type RoleSnapshot struct {
	Name        string              `json:"name"`
	Permissions map[string][]string `json:"permissions"`
	Scopes      map[string][]string `json:"scopes,omitempty"`
}

// ModuleCatalog describes a module and all known actions and RLS scopes defined across the policy.
type ModuleCatalog struct {
	Name    string   `json:"name"`
	Actions []string `json:"actions"`
	Scopes  []string `json:"scopes,omitempty"`
}

// Snapshot is a read-only, JSON-serializable view of the compiled RBAC policy.
type Snapshot struct {
	DefaultFallbackRole string          `json:"defaultFallbackRole"`
	SuperuserBypass     bool            `json:"superuserBypass"`
	Roles               []RoleSnapshot  `json:"roles"`
	Modules             []ModuleCatalog `json:"modules"`
}

// CatalogSnapshot returns a deterministic snapshot of roles, modules, and permissions.
func (p *Policy) CatalogSnapshot() Snapshot {
	if p == nil {
		return Snapshot{DefaultFallbackRole: "guest", SuperuserBypass: false}
	}

	roleNames := make([]string, 0, len(p.permissions))
	moduleActions := make(map[string]map[string]struct{})
	moduleScopes := make(map[string]map[string]struct{})
	collectModuleEntries := func(byRole map[string]map[string]map[string]struct{}, target map[string]map[string]struct{}) {
		for _, mods := range byRole {
			for modName, entries := range mods {
				if _, ok := target[modName]; !ok {
					target[modName] = make(map[string]struct{})
				}
				for entryName := range entries {
					target[modName][entryName] = struct{}{}
				}
			}
		}
	}
	for roleName := range p.permissions {
		roleNames = append(roleNames, roleName)
	}
	collectModuleEntries(p.permissions, moduleActions)
	collectModuleEntries(p.scopes, moduleScopes)
	sort.Strings(roleNames)

	flattenSorted := func(mods map[string]map[string]struct{}) map[string][]string {
		out := make(map[string][]string, len(mods))
		for modName, entries := range mods {
			list := make([]string, 0, len(entries))
			for entryName := range entries {
				list = append(list, entryName)
			}
			sort.Strings(list)
			out[modName] = list
		}
		return out
	}

	roles := make([]RoleSnapshot, 0, len(roleNames))
	for _, roleName := range roleNames {
		roleSnap := RoleSnapshot{
			Name:        roleName,
			Permissions: flattenSorted(p.permissions[roleName]),
		}
		if len(p.scopes[roleName]) > 0 {
			roleSnap.Scopes = flattenSorted(p.scopes[roleName])
		}
		roles = append(roles, roleSnap)
	}

	modNameSet := make(map[string]struct{}, len(moduleActions)+len(moduleScopes))
	for modName := range moduleActions {
		modNameSet[modName] = struct{}{}
	}
	for modName := range moduleScopes {
		modNameSet[modName] = struct{}{}
	}
	modNames := make([]string, 0, len(modNameSet))
	for modName := range modNameSet {
		modNames = append(modNames, modName)
	}
	sort.Strings(modNames)

	modules := make([]ModuleCatalog, 0, len(modNames))
	for _, modName := range modNames {
		actList := make([]string, 0, len(moduleActions[modName]))
		for actName := range moduleActions[modName] {
			actList = append(actList, actName)
		}
		sort.Strings(actList)

		var scopeList []string
		if len(moduleScopes[modName]) > 0 {
			scopeList = make([]string, 0, len(moduleScopes[modName]))
			for scopeName := range moduleScopes[modName] {
				scopeList = append(scopeList, scopeName)
			}
			sort.Strings(scopeList)
		}

		modules = append(modules, ModuleCatalog{
			Name:    modName,
			Actions: actList,
			Scopes:  scopeList,
		})
	}

	return Snapshot{
		DefaultFallbackRole: p.fallbackRole,
		SuperuserBypass:     false,
		Roles:               roles,
		Modules:             modules,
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

// RolesWithPermission returns all role names in the policy that grant the given module action.
func (p *Policy) RolesWithPermission(module, action string) []string {
	if p == nil {
		return nil
	}
	var allowed []string
	for _, r := range p.CatalogSnapshot().Roles {
		for _, act := range r.Permissions[module] {
			if act == action {
				allowed = append(allowed, r.Name)
				break
			}
		}
	}
	return allowed
}

// RegisterIntrospectionRoutes mounts GET /rbac/access and GET /rbac/matrix on protected.
func RegisterIntrospectionRoutes(protected fiber.Router, checker SuperuserChecker, userIDFromCtx func(fiber.Ctx) uint, policy *Policy) {
	protected.Get("/rbac/access", func(c fiber.Ctx) error {
		canManage := false
		if checker != nil && userIDFromCtx != nil {
			canManage = checker.IsSuperuser(c.Context(), userIDFromCtx(c))
		}
		return c.JSON(fiber.Map{"can_manage": canManage})
	})
	protected.Get("/rbac/matrix", RequireSuperuser(checker), func(c fiber.Ctx) error {
		if policy == nil {
			return c.JSON(Snapshot{})
		}
		return c.JSON(policy.CatalogSnapshot())
	})
}
