#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PACKAGE_DIR"

if [ -f ".env.test" ]; then
  # shellcheck disable=SC1091
  set -a
  source .env.test
  set +a
fi

NODE_ENV=test
export NODE_ENV

echo "Running tests..."
npx vitest run "$@"
