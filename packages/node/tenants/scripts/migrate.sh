#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(dirname "$SCRIPT_DIR")"
MIGRATIONS_DIR="$PACKAGE_DIR/database/migrations"
SCHEMA_LOCK="$PACKAGE_DIR/database/schema.lock"

cd "$PACKAGE_DIR"

if [[ ! -f .env ]]; then
  echo "[migrate.sh] .env not found — copying from .env.example"
  cp .env.example .env
fi

# shellcheck disable=SC1091
source .env 2>/dev/null || true

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "[migrate.sh] ERROR: DATABASE_URL is not set" >&2
  exit 1
fi

DIRECTION="${1:-up}"
TARGET="${2:-}"

run_migration() {
  local file="$1"
  echo "[migrate.sh] Applying: $(basename "$file")"
  psql "$DATABASE_URL" -f "$file" -v ON_ERROR_STOP=1
}

if [[ "$DIRECTION" == "down" ]]; then
  LOCK_VERSION="$(cat "$SCHEMA_LOCK" | tr -d '[:space:]')"
  ROLLBACK_FILE="$MIGRATIONS_DIR/${LOCK_VERSION}_init.rollback.sql"

  if [[ -n "$TARGET" ]]; then
    ROLLBACK_FILE="$MIGRATIONS_DIR/${TARGET}.rollback.sql"
  fi

  if [[ ! -f "$ROLLBACK_FILE" ]]; then
    echo "[migrate.sh] ERROR: rollback file not found: $ROLLBACK_FILE" >&2
    exit 1
  fi

  run_migration "$ROLLBACK_FILE"
  echo "[migrate.sh] Rollback complete."
  exit 0
fi

# Forward migrations — apply all .sql files that are NOT rollback files, in order
LOCK_VERSION="$(cat "$SCHEMA_LOCK" | tr -d '[:space:]')"
echo "[migrate.sh] Schema lock at: $LOCK_VERSION"

APPLIED=0
while IFS= read -r -d '' migration; do
  filename="$(basename "$migration")"
  # Skip rollback files
  [[ "$filename" == *.rollback.sql ]] && continue

  echo "[migrate.sh] Running migration: $filename"
  run_migration "$migration"
  APPLIED=$((APPLIED + 1))
done < <(find "$MIGRATIONS_DIR" -name "*.sql" ! -name "*.rollback.sql" -print0 | sort -z)

if [[ $APPLIED -eq 0 ]]; then
  echo "[migrate.sh] No migrations to apply."
else
  echo "[migrate.sh] Applied $APPLIED migration(s) successfully."
fi
