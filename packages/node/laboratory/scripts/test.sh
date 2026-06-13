#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PKG_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PKG_DIR"

if [ -f .env.test ]; then
  set -o allexport
  # shellcheck disable=SC1091
  source .env.test
  set +o allexport
fi

NODE_ENV=test
export NODE_ENV

echo "Running laboratory tests..."
npx vitest run "${@}"
