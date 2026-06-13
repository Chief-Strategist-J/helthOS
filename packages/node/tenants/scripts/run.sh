#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PACKAGE_DIR"

if [[ ! -f .env ]]; then
  echo "[run.sh] .env not found — copying from .env.example"
  cp .env.example .env
fi

# shellcheck disable=SC1091
source .env 2>/dev/null || true

echo "[run.sh] Building TypeScript..."
npx tsc --noEmit 2>&1 | head -50 || true

echo "[run.sh] Starting node.tenants on port ${PORT:-3002}..."
exec npx ts-node src/index.ts
