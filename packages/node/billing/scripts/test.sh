#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PACKAGE_DIR"

if [ -f .env.test ]; then
  # shellcheck disable=SC1091
  set -a
  source .env.test
  set +a
elif [ -f .env ]; then
  # shellcheck disable=SC1091
  set -a
  source .env
  set +a
fi

echo "Running Vitest unit tests..."
npx vitest run "$@"
