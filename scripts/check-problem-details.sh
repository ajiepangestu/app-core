#!/usr/bin/env bash
set -euo pipefail

repo_root="$(git rev-parse --show-toplevel)"
cd "$repo_root"

failed=0

check_forbidden() {
  local description="$1"
  local pattern="$2"
  shift 2

  local matches
  matches="$(rg -n "$pattern" "$@" || true)"
  if [[ -n "$matches" ]]; then
    printf 'ERROR: %s\n%s\n\n' "$description" "$matches" >&2
    failed=1
  fi
}

check_forbidden \
  "BFF errors must use the shared RFC 9457 writer." \
  "NextResponse\\.json\\(" \
  web/src/app web/src/lib/auth

check_forbidden \
  "Frontend code must not infer an error field from message text." \
  "lowerMsg|errorMsg[^\\n]*includes\\(['\"](?:username|email|duplicate|conflict|already exists)" \
  web/src/features web/src/components web/src/utils -g '*.ts' -g '*.tsx'

check_forbidden \
  "extractErrorMessage is exhaustive; do not append a second message fallback." \
  "extractErrorMessage\\([^)]*\\)[[:space:]]*\\|\\|" \
  web/src -g '*.ts' -g '*.tsx'

check_forbidden \
  "Form errors must use one exact identifier, not retry another key." \
  "showErrorMessage\\[[^]]+\\][[:space:]]*\\?\\?[[:space:]]*showErrorMessage" \
  web/src -g '*.ts' -g '*.tsx'

check_forbidden \
  "Problem translation must use catalog lookup, not per-code condition branches." \
  "\\bif[[:space:]]*\\(" \
  web/src/utils/problemTranslations.ts

check_forbidden \
  "Orval communication must not inspect Problem Details shapes at runtime." \
  "isProblemDetails|invalid Problem Details response" \
  web/src/lib/orvalFetcher.ts web/src/utils/errorHandler.ts

check_forbidden \
  "Backend Problem Details must use English technical messages." \
  "problem\\.(New|Wrap)\\([^\\n]*(Anda|Transaksi|sudah|tidak|harus|gagal|digunakan|ditemukan)" \
  api/internal -g '*.go'

check_forbidden \
  "Registered application problems require an explicit non-empty detail." \
  "problem\\.(New|Wrap)\\([^\\n]*,[[:space:]]*\"\"" \
  api/internal -g '*.go'

check_forbidden \
  "Go handlers must return errors to the global handler, not write ad-hoc error JSON." \
  "fiber\\.Map\\{[^\\n]*['\"](?:error|detail|message)['\"]" \
  api/internal -g '*.go'

problem_handler="api/internal/platform/problem/handler.go"
if [[ ! -f "$problem_handler" ]]; then
  problem_handler="$(cd api && go list -f '{{.Dir}}' github.com/ajiepangestu/app-core/go/problem)/handler.go"
fi
problem_files=("$problem_handler")
if [[ -f "api/internal/config/problems.go" ]]; then
  problem_files+=("api/internal/config/problems.go")
fi
backend_codes="$(rg -o '^[[:space:]]*\"[a-z0-9_.-]+\"[[:space:]]*:' "${problem_files[@]}" | sed -E 's/.*\"([^\"]+)\".*/\1/' | sort -u)"
frontend_codes="$(rg -o "^[[:space:]]*'[a-z0-9_.-]+':" web/src/utils/problemTranslations.ts web/src/locales/id/problems.ts | sed -E "s/.*'([^']+)'.*/\1/" | sort -u)"
missing_codes="$(comm -23 <(printf '%s\n' "$backend_codes") <(printf '%s\n' "$frontend_codes"))"
if [[ -n "$missing_codes" ]]; then
  printf 'ERROR: Backend Problem Details codes missing frontend translations:\n%s\n\n' "$missing_codes" >&2
  failed=1
fi

if (( failed != 0 )); then
  exit 1
fi

echo "Problem Details checks passed."
