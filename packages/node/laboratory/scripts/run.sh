#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PKG_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PKG_DIR"

if [ -f .env ]; then
  set -o allexport
  # shellcheck disable=SC1091
  source .env
  set +o allexport
fi

NODE_ENV="${NODE_ENV:-development}"
export NODE_ENV

echo "Starting laboratory service (NODE_ENV=${NODE_ENV})..."

if [ "$NODE_ENV" = "production" ]; then
  node dist/index.js
else
  npx ts-node src/index.ts
fi
