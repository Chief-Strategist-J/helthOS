#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PACKAGE_DIR"

if [ -f ".env.test" ]; then
  set -o allexport
  source .env.test
  set +o allexport
fi

echo "Running tests for @healthos/appointments..."
exec npx vitest run "$@"
