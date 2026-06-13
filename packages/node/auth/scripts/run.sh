#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

# Required environment variables
: "${DATABASE_URL:?DATABASE_URL is required}"
: "${JWT_SECRET:?JWT_SECRET is required}"

echo "Running database migrations..."
bash "${SCRIPT_DIR}/migrate.sh"

echo "Starting node.auth service..."
cd "${PACKAGE_ROOT}" && npx ts-node src/index.ts
