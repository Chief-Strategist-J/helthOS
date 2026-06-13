#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PKG_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
MIGRATIONS_DIR="${PKG_DIR}/database/migrations"
SCHEMA_LOCK="${PKG_DIR}/database/schema.lock"

ENV_FILE="${PKG_DIR}/.env"
if [[ -f "${ENV_FILE}" ]]; then
  # shellcheck disable=SC1090
  set -a && source "${ENV_FILE}" && set +a
fi

DATABASE_URL="${DATABASE_URL:?DATABASE_URL must be set}"

DIRECTION="${1:-up}"

if [[ "${DIRECTION}" == "down" ]]; then
  echo "==> Running rollback migration..."
  LATEST=$(cat "${SCHEMA_LOCK}" | tr -d '[:space:]')
  ROLLBACK_FILE="${MIGRATIONS_DIR}/${LATEST}_init.rollback.sql"
  if [[ ! -f "${ROLLBACK_FILE}" ]]; then
    echo "ERROR: Rollback file not found: ${ROLLBACK_FILE}"
    exit 1
  fi
  psql "${DATABASE_URL}" -f "${ROLLBACK_FILE}"
  echo "==> Rollback complete."
  exit 0
fi

echo "==> Running forward migrations..."

APPLIED_LOCK=$(cat "${SCHEMA_LOCK}" | tr -d '[:space:]')

for migration_file in "${MIGRATIONS_DIR}"/*.sql; do
  filename="$(basename "${migration_file}")"

  # Skip rollback files
  if [[ "${filename}" == *".rollback.sql" ]]; then
    continue
  fi

  migration_num="${filename%%_*}"

  if [[ "${migration_num}" -le "${APPLIED_LOCK}" ]] 2>/dev/null; then
    echo "  [skip] ${filename} (already applied)"
    continue
  fi

  echo "  [apply] ${filename}"
  psql "${DATABASE_URL}" -f "${migration_file}"

  echo "${migration_num}" > "${SCHEMA_LOCK}"
  echo "  [lock] schema.lock updated to ${migration_num}"
done

echo "==> Migrations complete. Current lock: $(cat "${SCHEMA_LOCK}")"
