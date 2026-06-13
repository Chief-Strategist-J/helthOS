#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(dirname "$SCRIPT_DIR")"
MIGRATIONS_DIR="$PACKAGE_DIR/database/migrations"
SCHEMA_LOCK="$PACKAGE_DIR/database/schema.lock"

cd "$PACKAGE_DIR"

if [ ! -f .env ]; then
  echo "No .env file found. Copying from .env.example..."
  cp .env.example .env
fi

# shellcheck disable=SC1091
set -a
source .env
set +a

DATABASE_URL="${DATABASE_URL:?DATABASE_URL must be set}"

echo "Running migrations against: ${DATABASE_URL%%@*}@..."

CURRENT_MIGRATION=0
if [ -f "$SCHEMA_LOCK" ]; then
  CURRENT_MIGRATION=$(cat "$SCHEMA_LOCK" | tr -d '[:space:]')
fi

echo "Current schema version: ${CURRENT_MIGRATION}"

RAN=0
for migration_file in "$MIGRATIONS_DIR"/*.sql; do
  filename="$(basename "$migration_file")"

  # Skip rollback files
  if [[ "$filename" == *".rollback.sql" ]]; then
    continue
  fi

  # Extract the migration number (e.g. 0001 from 0001_init.sql)
  migration_number="${filename%%_*}"

  if [[ "$migration_number" -le "$CURRENT_MIGRATION" ]]; then
    echo "  Skipping already-applied migration: $filename"
    continue
  fi

  echo "  Applying migration: $filename"
  psql "$DATABASE_URL" -f "$migration_file"

  echo "$migration_number" > "$SCHEMA_LOCK"
  echo "  Updated schema.lock to: $migration_number"
  RAN=$((RAN + 1))
done

if [ "$RAN" -eq 0 ]; then
  echo "No new migrations to apply."
else
  echo "Applied $RAN migration(s) successfully."
fi
