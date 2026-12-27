#!/usr/bin/env bash
set -euo pipefail

repo_root="$(git rev-parse --show-toplevel)"
cd "$repo_root"

readonly scan_paths=(
  web/src/components/charts
  web/src/features
)

failed=0

check_forbidden() {
  local description="$1"
  local pattern="$2"
  shift 2

  local matches
  matches="$(rg -n "$pattern" "$@" -g '*.ts' -g '*.tsx' || true)"
  if [[ -n "$matches" ]]; then
    printf 'ERROR: %s\n%s\n\n' "$description" "$matches" >&2
    failed=1
  fi
}

check_forbidden \
  "Use generated Orval SWR hooks instead of raw useSWR in feature code." \
  "import[[:space:]]+useSWR[[:space:]]+from[[:space:]]+['\"]swr['\"]|\\buseSWR(?:<|\\()" \
  "${scan_paths[@]}"

check_forbidden \
  "Use generated Orval functions instead of fetchWithAuth in feature code." \
  "fetchWithAuth" \
  "${scan_paths[@]}"

check_forbidden \
  "Do not assemble API requests from URL constants in feature code." \
  "\\b[A-Z][A-Z0-9_]*_URL\\b" \
  "${scan_paths[@]}"

check_forbidden \
  "All server-state hooks must revalidate when the page regains focus." \
  "revalidateOnFocus[[:space:]]*:[[:space:]]*false" \
  web/src

check_forbidden \
  "Do not add manual focus/visibility refresh listeners; SWR owns focus revalidation." \
  "addEventListener\\([[:space:]]*['\"](focus|visibilitychange)['\"]" \
  web/src/components/charts \
  web/src/features

check_forbidden \
  "Use standard 'select' with generated SWR dropdown hooks instead of ad-hoc 'asyncSelect' in form field definitions." \
  "type[[:space:]]*:[[:space:]]*['\"]asyncSelect['\"]|asyncSearch[[:space:]]*:" \
  "${scan_paths[@]}"

check_forbidden \
  "Locale dictionaries must keep their typed PartialFieldDictionary; never loosen it to <any>." \
  "PartialFieldDictionary<any>" \
  web/src/locales

check_forbidden \
  "Use @/utils/currency or @/utils/date instead of inline toLocale*/Intl formatters in UI/feature code." \
  "toLocale(Date|Time)?String\\(['\"]id-ID['\"]|new[[:space:]]+Intl\\.(NumberFormat|DateTimeFormat)" \
  web/src/components \
  web/src/features

check_forbidden \
  "Avoid 'as any' type casts in frontend code; use explicit types or generated OpenAPI schemas." \
  "\\bas[[:space:]]+any\\b" \
  web/src/components \
  web/src/features \
  web/src/hooks \
  web/src/utils

check_forbidden \
  "Use useRenderTimeSync from web-core instead of duplicating previous-prop state synchronization." \
  "const[[:space:]]*\\[[[:space:]]*(prev|previous)[A-Z][A-Za-z0-9]*[[:space:]]*,[[:space:]]*set(Prev|Previous)[A-Z][A-Za-z0-9]*[[:space:]]*\\][[:space:]]*=[[:space:]]*useState" \
  web/src

# Reject parent relative imports (../) in hand-written web/src code; always use @/ path aliases.
parent_rel_matches="$(rg -n "from ['\"]\.\./" web/src -g '*.ts' -g '*.tsx' -g '!web/src/api/generated/**' || true)"
if [[ -n "$parent_rel_matches" ]]; then
  printf 'ERROR: Do not use parent relative imports (../); always use @/ path aliases:\n%s\n\n' "$parent_rel_matches" >&2
  failed=1
fi

# Reject deep imports into @/features/<domain>/... from app/components or other features (must use @/features/<domain> barrel).
check_forbidden \
  "Import features from app/ or components/ only via their root barrel (@/features/<domain>), never deep-import internal subpaths." \
  "from ['\"]@/features/[^/'\"]+/.+['\"]" \
  web/src/app \
  web/src/components

for feat_dir in web/src/features/*; do
  [ -d "$feat_dir" ] || continue
  feat_name="$(basename "$feat_dir")"
  deep_matches="$(rg -n "from ['\"]@/features/[^/'\"]+/.+['\"]" "$feat_dir" -g '*.ts' -g '*.tsx' | grep -v "@/features/${feat_name}/" || true)"
  if [[ -n "$deep_matches" ]]; then
    printf 'ERROR: Cross-feature deep import detected in %s (import from @/features/<domain> barrel instead):\n%s\n\n' "$feat_name" "$deep_matches" >&2
    failed=1
  fi
done

if (( failed != 0 )); then
  exit 1
fi


echo "Frontend data-flow checks passed."
