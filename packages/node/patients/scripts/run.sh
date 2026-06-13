#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PACKAGE_DIR"

if [ -f ".env" ]; then
  # shellcheck disable=SC1091
  set -a
  source .env
  set +a
fi

NODE_ENV="${NODE_ENV:-development}"
export NODE_ENV

if [ "$NODE_ENV" = "production" ]; then
  echo "Starting patients service (production)..."
  node dist/index.js
else
  echo "Starting patients service (development)..."
  npx ts-node src/index.ts
fi
