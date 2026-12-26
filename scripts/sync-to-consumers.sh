#!/usr/bin/env bash
set -euo pipefail

CORE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ROOT_DIR="$(cd "$CORE_DIR/.." && pwd)"

CANONICAL_SCRIPTS=(
  check-migrations.sh
  check-module-structure.sh
  check-problem-details.sh
  check-frontend-data-flow.sh
  init-project.sh
  new-module.sh
  setup-git-hooks.sh
)

for app in kingmobilindo sanautocars putrajaya; do
  target_dir="$ROOT_DIR/$app/scripts"
  if [[ ! -d "$target_dir" ]]; then
    echo "skip: $target_dir not found"
    continue
  fi
  for f in "${CANONICAL_SCRIPTS[@]}"; do
    cp "$CORE_DIR/scripts/$f" "$target_dir/$f"
  done
  echo "synced canonical scripts -> $app/scripts"
done
