#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PACKAGE_DIR"

if [ -f ".env" ]; then
  set -o allexport
  source .env
  set +o allexport
fi

echo "Starting HealthOS Appointments service..."
exec npx ts-node src/index.ts
