#!/usr/bin/env bash
set -euo pipefail

MIG_DIR="api/migrations"
if [[ ! -d "$MIG_DIR" ]]; then
  echo "ERROR: $MIG_DIR not found"
  exit 1
fi

fail=0
expected_num=1

shopt -s nullglob
up_files=("$MIG_DIR"/*.up.sql)
down_files=("$MIG_DIR"/*.down.sql)

if [[ ${#up_files[@]} -eq 0 ]]; then
  echo "ERROR: No .up.sql files found in $MIG_DIR"
  exit 1
fi

# 1. Check matching .up.sql <-> .down.sql pairs and sequential numbering
for up in "${up_files[@]}"; do
  base=$(basename "$up" .up.sql)
  down="$MIG_DIR/$base.down.sql"
  if [[ ! -f "$down" ]]; then
    echo "ERROR: Missing down migration for $up ($down)"
    fail=1
  fi

  if [[ ! "$base" =~ ^([0-9]{6})_[a-z0-9_]+$ ]]; then
    echo "ERROR: Invalid migration filename '$base' (expected NNNNNN_snake_case)"
    fail=1
  else
    num=$((10#${BASH_REMATCH[1]}))
    if [[ "$num" -ne "$expected_num" ]]; then
      echo "ERROR: Migration version gap or duplicate at $up (expected $(printf '%06d' "$expected_num"), got ${BASH_REMATCH[1]})"
      fail=1
    fi
    expected_num=$((num + 1))
  fi

  # 2. Reject pg_dump's SET lock_timeout = 0;
  if grep -Eqi 'SET\s+lock_timeout\s*=\s*0\s*;' "$up"; then
    echo "ERROR: $up contains 'SET lock_timeout = 0;' (remove pg_dump boilerplate)"
    fail=1
  fi

  # 3. Require SET lock_timeout when altering tables or creating indexes
  if grep -Eqi '\b(ALTER\s+TABLE|CREATE\s+(UNIQUE\s+)?INDEX)\b' "$up"; then
    if ! grep -Eqi 'SET\s+lock_timeout\s*=' "$up"; then
      echo "ERROR: $up runs ALTER TABLE or CREATE INDEX without setting 'SET lock_timeout'"
      fail=1
    fi
  fi

  # 4. Guard against destructive / breaking DDL unless explicitly acknowledged
  if grep -Eqi '\b(DROP\s+COLUMN|RENAME\s+COLUMN|RENAME\s+TO|DROP\s+TABLE|ALTER\s+COLUMN\s+\w+\s+TYPE)\b' "$up"; then
    if ! grep -qi 'zero-downtime-ack:' "$up"; then
      echo "ERROR: $up contains breaking/locking DDL (DROP/RENAME/TYPE change)."
      echo "       Use Expand & Contract across 2 releases, or document with '-- zero-downtime-ack: <reason>'."
      fail=1
    fi
  fi
done

for down in "${down_files[@]}"; do
  base=$(basename "$down" .down.sql)
  up="$MIG_DIR/$base.up.sql"
  if [[ ! -f "$up" ]]; then
    echo "ERROR: Orphan down migration without matching up file: $down"
    fail=1
  fi
done

if [[ $fail -ne 0 ]]; then
  exit 1
fi

echo "OK: ${#up_files[@]} migration pairs in $MIG_DIR passed zero-downtime checks."
