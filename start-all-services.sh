#!/usr/bin/env bash
# HealthOS — start all microservices as detached daemons
# Each service is launched via setsid so it survives this script exiting.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_DIR="${SCRIPT_DIR}/logs"
PID_DIR="${LOG_DIR}"
mkdir -p "${LOG_DIR}"

declare -A SERVICES=(
  ["auth"]="3001"
  ["tenants"]="3002"
  ["users"]="3003"
  ["patients"]="3004"
  ["appointments"]="3005"
  ["clinical"]="3006"
  ["billing"]="3007"
  ["pharmacy"]="3008"
  ["laboratory"]="3009"
  ["inventory"]="3010"
  ["reports"]="3011"
)

echo "Starting HealthOS Microservices..."

for service in "${!SERVICES[@]}"; do
  port="${SERVICES[$service]}"
  pkg_dir="${SCRIPT_DIR}/packages/node/${service}"

  # Ensure .env exists
  if [ ! -f "${pkg_dir}/.env" ]; then
    cp "${pkg_dir}/.env.example" "${pkg_dir}/.env"
  fi

  echo "  → node.${service} on port ${port}"

  # Build env export list from .env
  env_exports=$(grep -v '^\s*#' "${pkg_dir}/.env" | grep '=' | xargs)

  # Spawn a fully detached process (new session, no SIGHUP)
  setsid env $env_exports node "${pkg_dir}/dist/index.js" \
    >"${LOG_DIR}/${service}.log" 2>&1 &
  echo $! >"${PID_DIR}/${service}.pid"
done

echo ""
echo "All services launched! Waiting 25 seconds for OTEL + DB init..."
sleep 25

echo "----------------------------------------"
echo "Service Port Status Check:"
echo "----------------------------------------"
all_ok=true
for service in "${!SERVICES[@]}"; do
  port="${SERVICES[$service]}"
  if nc -z localhost "${port}" >/dev/null 2>&1; then
    # Quick HTTP health check
    health=$(curl -sf "http://localhost:${port}/health" 2>/dev/null || echo '{"status":"no-health-route"}')
    echo -e "node.${service} (Port ${port}): \033[0;32mONLINE\033[0m  ${health}"
  else
    echo -e "node.${service} (Port ${port}): \033[0;31mOFFLINE\033[0m — see logs/${service}.log"
    all_ok=false
  fi
done
echo "----------------------------------------"

if $all_ok; then
  echo -e "\033[0;32m✓ All 11 HealthOS microservices are running.\033[0m"
else
  echo -e "\033[0;33m⚠  Some services failed. Check logs/ for details.\033[0m"
fi
