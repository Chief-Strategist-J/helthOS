#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(dirname "$SCRIPT_DIR")"
MIGRATIONS_DIR="$PACKAGE_DIR/database/migrations"
SCHEMA_LOCK="$PACKAGE_DIR/database/schema.lock"

cd "$PACKAGE_DIR"

if [ -f ".env" ]; then
  # shellcheck disable=SC2046
  export $(grep -v '^#' .env | xargs)
fi

DATABASE_URL="${DATABASE_URL:?DATABASE_URL must be set}"

echo "[pharmacy] Running migrations against: $DATABASE_URL"

CURRENT_LOCK="0000"
if [ -f "$SCHEMA_LOCK" ]; then
  CURRENT_LOCK="$(tr -d '[:space:]' < "$SCHEMA_LOCK")"
fi

echo "[pharmacy] Current schema lock: $CURRENT_LOCK"

for migration_file in "$MIGRATIONS_DIR"/[0-9]*.sql; do
  # Skip rollback files
  [[ "$migration_file" == *.rollback.sql ]] && continue

  filename="$(basename "$migration_file")"
  migration_num="${filename%%_*}"

  if [[ "$migration_num" > "$CURRENT_LOCK" ]]; then
    echo "[pharmacy] Applying migration: $filename"
    psql "$DATABASE_URL" -f "$migration_file"
    echo "$migration_num" > "$SCHEMA_LOCK"
    echo "[pharmacy] Applied: $filename (lock updated to $migration_num)"
  else
    echo "[pharmacy] Skipping (already applied): $filename"
  fi
done

echo "[pharmacy] Migrations complete. Schema lock: $(cat "$SCHEMA_LOCK")"
