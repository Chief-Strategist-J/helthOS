#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

: "${DATABASE_URL:?DATABASE_URL is required}"

LOCK_FILE="${PACKAGE_ROOT}/database/schema.lock"
MIGRATIONS_DIR="${PACKAGE_ROOT}/database/migrations"

CURRENT=$(cat "${LOCK_FILE}" 2>/dev/null || echo "0000")
echo "Current schema version: ${CURRENT}"

for migration in "${MIGRATIONS_DIR}"/[0-9]*.sql; do
  # Skip rollback files
  [[ "${migration}" == *.rollback.sql ]] && continue

  NUM=$(basename "${migration}" | cut -d_ -f1)

  if [[ "${NUM}" > "${CURRENT}" ]]; then
    echo "Applying migration ${NUM}: ${migration}..."
    psql "${DATABASE_URL}" -f "${migration}"
    echo "${NUM}" > "${LOCK_FILE}"
    echo "Applied ${NUM}"
  else
    echo "Skipping migration ${NUM} (already applied)"
  fi
done

echo "Migrations complete. Schema version: $(cat "${LOCK_FILE}")"
