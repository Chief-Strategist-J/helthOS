#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PACKAGE_DIR"

if [ ! -f .env ]; then
  echo "No .env file found. Copying from .env.example..."
  cp .env.example .env
fi

# shellcheck disable=SC1091
set -a
source .env
set +a

echo "Starting HealthOS Billing service on port ${PORT:-3007}..."
exec npx ts-node src/index.ts
