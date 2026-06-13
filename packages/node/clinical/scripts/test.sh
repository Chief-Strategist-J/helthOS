#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

cd "${PACKAGE_DIR}"

if [ -f ".env.test" ]; then
  set -o allexport
  # shellcheck disable=SC1091
  source .env.test
  set +o allexport
elif [ -f ".env" ]; then
  set -o allexport
  # shellcheck disable=SC1091
  source .env
  set +o allexport
fi

echo "[clinical] Running tests..."
exec npx vitest run "$@"
