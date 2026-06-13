#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(dirname "$SCRIPT_DIR")"
MIGRATIONS_DIR="$PACKAGE_DIR/database/migrations"
SCHEMA_LOCK="$PACKAGE_DIR/database/schema.lock"

cd "$PACKAGE_DIR"

if [ -f ".env" ]; then
  # shellcheck disable=SC1091
  set -a
  source .env
  set +a
fi

DATABASE_URL="${DATABASE_URL:?DATABASE_URL is required}"

echo "Running migrations against: $DATABASE_URL"

# Read the last applied migration from schema.lock
LAST_APPLIED="0000"
if [ -f "$SCHEMA_LOCK" ]; then
  LAST_APPLIED="$(tr -d '[:space:]' < "$SCHEMA_LOCK")"
fi

echo "Last applied migration: $LAST_APPLIED"

APPLIED_COUNT=0

for migration_file in "$MIGRATIONS_DIR"/[0-9][0-9][0-9][0-9]_*.sql; do
  # Skip rollback files
  [[ "$migration_file" == *".rollback.sql" ]] && continue

  migration_num="$(basename "$migration_file" | cut -d_ -f1)"

  if [[ "$migration_num" > "$LAST_APPLIED" ]]; then
    echo "Applying migration: $(basename "$migration_file")"
    psql "$DATABASE_URL" -f "$migration_file"
    echo "$migration_num" > "$SCHEMA_LOCK"
    APPLIED_COUNT=$((APPLIED_COUNT + 1))
    echo "Applied: $(basename "$migration_file")"
  fi
done

if [ "$APPLIED_COUNT" -eq 0 ]; then
  echo "No new migrations to apply."
else
  echo "Done. Applied $APPLIED_COUNT migration(s). Schema lock: $(cat "$SCHEMA_LOCK")"
fi
