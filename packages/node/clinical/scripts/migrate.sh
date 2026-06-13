#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
MIGRATIONS_DIR="${PACKAGE_DIR}/database/migrations"
SCHEMA_LOCK="${PACKAGE_DIR}/database/schema.lock"

cd "${PACKAGE_DIR}"

if [ -f ".env" ]; then
  set -o allexport
  # shellcheck disable=SC1091
  source .env
  set +o allexport
fi

: "${DATABASE_URL:?DATABASE_URL environment variable is required}"

echo "[clinical] Running migrations against: ${DATABASE_URL}"

LAST_APPLIED=0
if [ -f "${SCHEMA_LOCK}" ]; then
  LAST_APPLIED=$(cat "${SCHEMA_LOCK}" | tr -d '[:space:]')
  LAST_APPLIED=$((10#${LAST_APPLIED}))
fi

echo "[clinical] Last applied migration: ${LAST_APPLIED}"

APPLIED=0
for migration_file in $(ls "${MIGRATIONS_DIR}"/*.sql | grep -v rollback | sort); do
  filename="$(basename "${migration_file}")"
  migration_num=$(echo "${filename}" | grep -oE '^[0-9]+' | sed 's/^0*//')
  migration_num=$((10#${migration_num}))

  if [ "${migration_num}" -le "${LAST_APPLIED}" ]; then
    echo "[clinical] Skipping ${filename} (already applied)"
    continue
  fi

  echo "[clinical] Applying ${filename}..."
  psql "${DATABASE_URL}" -f "${migration_file}"

  # Update schema.lock with zero-padded number
  printf "%04d\n" "${migration_num}" > "${SCHEMA_LOCK}"
  APPLIED=$((APPLIED + 1))
  echo "[clinical] Applied ${filename}"
done

if [ "${APPLIED}" -eq 0 ]; then
  echo "[clinical] No new migrations to apply."
else
  echo "[clinical] Applied ${APPLIED} migration(s). Schema lock: $(cat "${SCHEMA_LOCK}")"
fi
