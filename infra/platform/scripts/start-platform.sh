#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
docker compose -f "${SCRIPT_DIR}/../docker/docker-compose.platform.yaml" up -d
echo "Platform services started (postgres, redis, otel-collector)"
