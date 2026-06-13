#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PACKAGE_DIR"

if [[ ! -f .env ]]; then
  if [[ -f .env.example ]]; then
    cp .env.example .env
  fi
fi

# shellcheck disable=SC1091
source .env 2>/dev/null || true

echo "[test.sh] Running unit tests for node.tenants..."
npx vitest run --reporter=verbose "$@"
