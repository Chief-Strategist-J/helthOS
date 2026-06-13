#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(dirname "$SCRIPT_DIR")"
MIGRATIONS_DIR="$PACKAGE_DIR/database/migrations"
SCHEMA_LOCK="$PACKAGE_DIR/database/schema.lock"

if [ -f "$PACKAGE_DIR/.env" ]; then
  set -o allexport
  source "$PACKAGE_DIR/.env"
  set +o allexport
fi

if [ -z "${DATABASE_URL:-}" ]; then
  echo "ERROR: DATABASE_URL is not set" >&2
  exit 1
fi

CURRENT_MIGRATION="0000"
if [ -f "$SCHEMA_LOCK" ]; then
  CURRENT_MIGRATION="$(cat "$SCHEMA_LOCK" | tr -d '[:space:]')"
fi

echo "Current schema version: $CURRENT_MIGRATION"

APPLIED=0

for migration_file in "$MIGRATIONS_DIR"/*.sql; do
  # Skip rollback files
  if [[ "$migration_file" == *.rollback.sql ]]; then
    continue
  fi

  filename="$(basename "$migration_file")"
  migration_num="${filename%%_*}"

  if [[ "$migration_num" -le "$CURRENT_MIGRATION" ]]; then
    echo "Skipping $filename (already applied)"
    continue
  fi

  echo "Applying $filename..."
  psql "$DATABASE_URL" -f "$migration_file"

  echo "$migration_num" > "$SCHEMA_LOCK"
  APPLIED=$((APPLIED + 1))
  echo "Applied $filename — schema version now $migration_num"
done

if [ "$APPLIED" -eq 0 ]; then
  echo "No new migrations to apply."
else
  echo "Applied $APPLIED migration(s) successfully."
fi
