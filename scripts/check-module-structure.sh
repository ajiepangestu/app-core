#!/bin/bash
set -e

echo "Running architectural boundary & module structure checks..."

# 1. Check Platform Layer Isolation (No platform package may import internal/modules)
MODULE_ROOT=$(head -n 1 api/go.mod | awk '{print $2}')
PLATFORM_LEAKS=$(grep -rn "${MODULE_ROOT}/internal/modules" api/internal/platform/ 2>/dev/null || true)
if [ -n "$PLATFORM_LEAKS" ]; then
    echo "❌ Architectural Error: Found internal/modules imports inside api/internal/platform/:"
    echo "$PLATFORM_LEAKS"
    exit 1
fi
echo "✓ Platform layer is 100% domain-agnostic and decoupled."

# 2. Check Module Structure (Uniform 4-subpackage Clean Modular Monolith: domain/, repository/, service/, transport/http/)
# Supports 1-level (modules/<domain>) and 2-level (modules/<domain>/<subfeature>) leaf modules.
REQUIRED_DOMAIN_FILES=("model.go" "model_test.go" "ports.go" "ports_test.go")
REQUIRED_REPO_FILES=("repository.go" "repository_test.go")
REQUIRED_SERVICE_FILES=("service.go" "service_test.go")
REQUIRED_HTTP_FILES=("route.go" "route_test.go" "handler.go" "handler_test.go" "dto.go" "dto_test.go" "response.go" "response_test.go")
ERRORS=0
LEAF_MODULES=0

while IFS= read -r -d '' ROUTE_FILE; do
    HTTP_DIR=$(dirname "$ROUTE_FILE")
    TRANSPORT_DIR=$(dirname "$HTTP_DIR")
    MODULE_DIR=$(dirname "$TRANSPORT_DIR")
    if [ "$(basename "$HTTP_DIR")" != "http" ] || [ "$(basename "$TRANSPORT_DIR")" != "transport" ]; then
        echo "❌ Module structure error: '$ROUTE_FILE' must live under 'transport/http/route.go'"
        ERRORS=$((ERRORS + 1))
        continue
    fi
    MODULE_NAME=${MODULE_DIR#api/internal/modules/}
    LEAF_MODULES=$((LEAF_MODULES + 1))

    for REQ in "${REQUIRED_DOMAIN_FILES[@]}"; do
        if [ ! -f "$MODULE_DIR/domain/$REQ" ]; then
            echo "❌ Module structure error: Module '$MODULE_NAME' is missing 'domain/$REQ'"
            ERRORS=$((ERRORS + 1))
        fi
    done
    for REQ in "${REQUIRED_REPO_FILES[@]}"; do
        if [ ! -f "$MODULE_DIR/repository/$REQ" ]; then
            echo "❌ Module structure error: Module '$MODULE_NAME' is missing 'repository/$REQ'"
            ERRORS=$((ERRORS + 1))
        fi
    done
    for REQ in "${REQUIRED_SERVICE_FILES[@]}"; do
        if [ ! -f "$MODULE_DIR/service/$REQ" ]; then
            echo "❌ Module structure error: Module '$MODULE_NAME' is missing 'service/$REQ'"
            ERRORS=$((ERRORS + 1))
        fi
    done
    for REQ in "${REQUIRED_HTTP_FILES[@]}"; do
        if [ ! -f "$MODULE_DIR/transport/http/$REQ" ]; then
            echo "❌ Module structure error: Module '$MODULE_NAME' is missing 'transport/http/$REQ'"
            ERRORS=$((ERRORS + 1))
        fi
    done

    # Enforce 1:1 *_test.go pairing across all 4 subpackages
    for GO_FILE in "$MODULE_DIR"/domain/*.go "$MODULE_DIR"/repository/*.go "$MODULE_DIR"/service/*.go "$MODULE_DIR"/transport/http/*.go; do
        [ -f "$GO_FILE" ] || continue
        case "$GO_FILE" in
            *_test.go) continue ;;
        esac
        BASE="${GO_FILE%.go}"
        if [ ! -f "${BASE}_test.go" ]; then
            echo "❌ Module structure error: Module '$MODULE_NAME' is missing '${BASE}_test.go' for '$GO_FILE'"
            ERRORS=$((ERRORS + 1))
        fi
    done

    # Enforce 1-way DAG layer boundaries within the module
    if grep -rnE "(\"${MODULE_ROOT}/internal/modules/[^\"]+/(repository|service|transport/)|\"github\.com/gofiber/fiber)" "$MODULE_DIR/domain/"*.go 2>/dev/null | grep -v "_test.go" | grep -q .; then
        echo "❌ Layer leak in '$MODULE_NAME/domain': domain must not import repository, service, transport, or fiber"
        ERRORS=$((ERRORS + 1))
    fi
    if grep -rnE "(\"${MODULE_ROOT}/internal/modules/[^\"]+/(service|transport/)|\"github\.com/gofiber/fiber)" "$MODULE_DIR/repository/"*.go 2>/dev/null | grep -v "_test.go" | grep -q .; then
        echo "❌ Layer leak in '$MODULE_NAME/repository': repository must not import service, transport, or fiber"
        ERRORS=$((ERRORS + 1))
    fi
    if grep -rnE "(\"${MODULE_ROOT}/internal/modules/${MODULE_NAME}/repository\"|\"github\.com/gofiber/fiber)" "$MODULE_DIR/service/"*.go 2>/dev/null | grep -v "_test.go" | grep -q .; then
        echo "❌ Layer leak in '$MODULE_NAME/service': service must not import its own repository or fiber"
        ERRORS=$((ERRORS + 1))
    fi
    if grep -rnE "(\"${MODULE_ROOT}/internal/modules/[^\"]+/repository\"|\"gorm\.io/gorm\")" "$MODULE_DIR/transport/http/"*.go 2>/dev/null | grep -v "_test.go" | grep -q .; then
        echo "❌ Layer leak in '$MODULE_NAME/transport/http': transport/http must not import repository or gorm"
        ERRORS=$((ERRORS + 1))
    fi
done < <(find api/internal/modules -type f -path "*/transport/http/route.go" -print0 | sort -z)

if [ "$LEAF_MODULES" -eq 0 ]; then
    echo "❌ Module structure error: No leaf modules found under api/internal/modules/."
    exit 1
fi

if [ "$ERRORS" -gt 0 ]; then
    echo "❌ Total module structure violations: $ERRORS"
    exit 1
fi

echo "✓ All $LEAF_MODULES backend leaf modules follow the uniform 4-subpackage architecture (domain/repository/service/transport/http) with 1:1 *_test.go coverage and strict 1-way DAG boundaries."

# 2b. Check Backend Module File Size Discipline (max 600 lines per non-test Go file in modules/)
MAX_GO_LINES=600
SIZE_ERRORS=0
while IFS= read -r -d '' GO_FILE; do
    case "$GO_FILE" in
        *_test.go) continue ;;
    esac
    LINE_COUNT=$(wc -l < "$GO_FILE")
    if [ "$LINE_COUNT" -gt "$MAX_GO_LINES" ]; then
        echo "❌ Module file size error: '$GO_FILE' has $LINE_COUNT lines (max $MAX_GO_LINES). Split per sub-module or resource file."
        SIZE_ERRORS=$((SIZE_ERRORS + 1))
    fi
done < <(find api/internal/modules -type f -name "*.go" -print0 | sort -z)
if [ "$SIZE_ERRORS" -gt 0 ]; then
    exit 1
fi
echo "✓ All backend module Go files stay within the ${MAX_GO_LINES}-line limit."

# 2c. Check Frontend 2-Folder Feature Architecture (components/ and hooks/ only; no components/features/)
if [ -d "web/src/components/features" ]; then
    echo "❌ Frontend structure error: 'web/src/components/features/' is forbidden; move domain features under 'web/src/features/<domain>/'."
    exit 1
fi
FEATURE_DIR_ERRORS=0
for FEAT_SUB in web/src/features/*/*; do
    if [ -d "$FEAT_SUB" ]; then
        SUB_NAME=$(basename "$FEAT_SUB")
        if [ "$SUB_NAME" != "components" ] && [ "$SUB_NAME" != "hooks" ]; then
            echo "❌ Frontend structure error: '$FEAT_SUB' violates the 2-folder feature standard (only 'components/' and 'hooks/' allowed)."
            FEATURE_DIR_ERRORS=$((FEATURE_DIR_ERRORS + 1))
        fi
    fi
done
if [ "$FEATURE_DIR_ERRORS" -gt 0 ]; then
    exit 1
fi
echo "✓ All frontend features follow the 2-folder architecture (components/ + hooks/)."

# 2c-bis. Check Frontend Feature Barrel Exports & No Deep Imports
BARREL_ERRORS=0
for FEAT_DIR in web/src/features/*; do
    if [ -d "$FEAT_DIR" ]; then
        if [ ! -f "$FEAT_DIR/index.ts" ]; then
            echo "❌ Frontend barrel error: '$FEAT_DIR/index.ts' is missing."
            BARREL_ERRORS=$((BARREL_ERRORS + 1))
        fi
        if [ -d "$FEAT_DIR/components" ] && [ ! -f "$FEAT_DIR/components/index.ts" ]; then
            echo "❌ Frontend barrel error: '$FEAT_DIR/components/index.ts' is missing."
            BARREL_ERRORS=$((BARREL_ERRORS + 1))
        fi
        if [ -d "$FEAT_DIR/hooks" ] && [ ! -f "$FEAT_DIR/hooks/index.ts" ]; then
            echo "❌ Frontend barrel error: '$FEAT_DIR/hooks/index.ts' is missing."
            BARREL_ERRORS=$((BARREL_ERRORS + 1))
        fi
    fi
done
DEEP_FEATURE_IMPORTS=$(grep -rnE "@/features/[^/'\"]+/(components|hooks)/" web/src qa 2>/dev/null || true)
if [ -n "$DEEP_FEATURE_IMPORTS" ]; then
    echo "❌ Frontend barrel error: deep feature imports found (use '@/features/<domain>' or '@/features/<domain>/(components|hooks)' barrel instead):"
    echo "$DEEP_FEATURE_IMPORTS"
    BARREL_ERRORS=$((BARREL_ERRORS + 1))
fi
COMPONENT_BARREL_IMPORTS=$(grep -rnE "from '@/components/(ui|form|tables|common|layout|auth|charts|providers|notifications)'" web/src/features web/src/app 2>/dev/null || true)
if [ -n "$COMPONENT_BARREL_IMPORTS" ]; then
    echo "❌ Frontend barrel error: shared component barrel imports found (import directly from concrete '@/components/...' files instead):"
    echo "$COMPONENT_BARREL_IMPORTS"
    BARREL_ERRORS=$((BARREL_ERRORS + 1))
fi
if [ "$BARREL_ERRORS" -gt 0 ]; then
    exit 1
fi
echo "✓ All frontend features use barrel exports and avoid deep feature or shared-component barrel imports."

# 2d. Check Frontend File Size Discipline (max 650 lines per hand-written TS/TSX file)
MAX_WEB_LINES=650
WEB_SIZE_ERRORS=0
while IFS= read -r -d '' WEB_FILE; do
    LINE_COUNT=$(wc -l < "$WEB_FILE")
    if [ "$LINE_COUNT" -gt "$MAX_WEB_LINES" ]; then
        echo "❌ Frontend file size error: '$WEB_FILE' has $LINE_COUNT lines (max $MAX_WEB_LINES). Split into smaller components or hooks."
        WEB_SIZE_ERRORS=$((WEB_SIZE_ERRORS + 1))
    fi
done < <(find web/src -type f \( -name "*.ts" -o -name "*.tsx" \) ! -path "web/src/api/generated/*" ! -name "schemaMetadata.ts" -print0)
if [ "$WEB_SIZE_ERRORS" -gt 0 ]; then
    exit 1
fi
echo "✓ All frontend source files stay within the ${MAX_WEB_LINES}-line limit."

# 3. Check Centralized Documentation & Link Integrity
python3 -c '
import os, re, sys
from urllib.parse import urlparse

errors = []

# Check forbidden stack markdown files
for root_dir in ["api", "web", "deployment"]:
    for dirpath, _, filenames in os.walk(root_dir):
        if "node_modules" in dirpath or ".next" in dirpath or "test-results" in dirpath or "/vendor" in dirpath or dirpath.endswith("vendor"):
            continue
        for f in filenames:
            if f.endswith(".md"):
                errors.append(f"❌ Forbidden sub-stack markdown file found: {os.path.join(dirpath, f)}. Documentation must remain centralized in docs/.")

# Check internal markdown link integrity
link_pattern = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")
for base in ["README.md", "AGENTS.md", "docs", "skills"]:
    if os.path.isfile(base):
        files = [base]
    elif os.path.isdir(base):
        files = [os.path.join(dp, f) for dp, _, fns in os.walk(base) for f in fns if f.endswith(".md")]
    else:
        continue
    for md_file in files:
        with open(md_file, "r", encoding="utf-8") as f:
            content = f.read()
        for match in link_pattern.finditer(content):
            label, target = match.groups()
            if target.startswith("http://") or target.startswith("https://") or target.startswith("file://") or target.startswith("mailto:") or target.startswith("#"):
                continue
            parsed = urlparse(target)
            target_path = parsed.path
            if not target_path:
                continue
            if target_path.startswith("/"):
                full_path = os.path.normpath(os.path.join(".", target_path.lstrip("/")))
            else:
                full_path = os.path.normpath(os.path.join(os.path.dirname(md_file), target_path))
            if not os.path.exists(full_path):
                errors.append(f"❌ Broken link in {md_file}: [{label}]({target}) -> target {full_path} does not exist.")

if errors:
    for e in errors:
        print(e)
    sys.exit(1)
'
echo "✓ Centralized documentation checks passed: No stack-local docs and all internal links valid."
echo "Module structure, platform isolation & documentation checks passed."
