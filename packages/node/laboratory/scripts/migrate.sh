#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PKG_DIR="$(dirname "$SCRIPT_DIR")"
MIGRATIONS_DIR="$PKG_DIR/database/migrations"
SCHEMA_LOCK="$PKG_DIR/database/schema.lock"

if [ -f "$PKG_DIR/.env" ]; then
  set -o allexport
  # shellcheck disable=SC1091
  source "$PKG_DIR/.env"
  set +o allexport
fi

DATABASE_URL="${DATABASE_URL:?DATABASE_URL environment variable is required}"

echo "Running migrations against: ${DATABASE_URL%%@*}@***"

RUN_SEEDS="${RUN_SEEDS:-false}"
SEEDS_DIR="$PKG_DIR/database/seeds"

for migration_file in "$MIGRATIONS_DIR"/*.sql; do
  # Skip rollback files
  if [[ "$migration_file" == *rollback* ]]; then
    continue
  fi

  filename="$(basename "$migration_file")"
  echo "Applying migration: $filename"
  psql "$DATABASE_URL" -f "$migration_file"
  echo "  Done: $filename"

  # Update schema.lock to the migration number
  migration_number="${filename%%_*}"
  echo "$migration_number" > "$SCHEMA_LOCK"
done

if [ "$RUN_SEEDS" = "true" ]; then
  echo "Running seeds..."
  for seed_file in "$SEEDS_DIR"/*.sql; do
    filename="$(basename "$seed_file")"
    echo "Applying seed: $filename"
    psql "$DATABASE_URL" -f "$seed_file"
    echo "  Done: $filename"
  done
fi

echo "Migration complete. Schema lock: $(cat "$SCHEMA_LOCK")"
