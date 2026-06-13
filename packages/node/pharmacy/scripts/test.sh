#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PACKAGE_DIR"

if [ -f ".env.test" ]; then
  # shellcheck disable=SC2046
  export $(grep -v '^#' .env.test | xargs)
fi

echo "[pharmacy] Running tests with Vitest..."
exec npx vitest run "$@"
