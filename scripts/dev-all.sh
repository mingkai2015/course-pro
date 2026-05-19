#!/usr/bin/env bash
# Start shop Postgres (Docker) + Spring :8081 + shop frontend :5173 + Helper :8000/:5174
# From repo root:
#   ./scripts/dev-all.sh
# Env:
#   DEV_ALL_SKIP_DB=1     skip Docker Postgres if you already have one on :5433
#   DEV_ALL_SKIP_HELPER=1 do not start course-helper
# Stop: Ctrl+C in this terminal; or course-helper/./local_start.sh --stop for helper only

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SHOP="$ROOT/course-shop"
HELPER="$ROOT/course-helper"
PID_ROOT="$ROOT/.dev-pids"
mkdir -p "$PID_ROOT"

shop_be_cleanup() {
  [ -f "$PID_ROOT/shop-backend.pid" ] && kill "$(cat "$PID_ROOT/shop-backend.pid")" 2>/dev/null || true
  rm -f "$PID_ROOT/shop-backend.pid"
}
shop_fe_cleanup() {
  [ -f "$PID_ROOT/shop-frontend.pid" ] && kill "$(cat "$PID_ROOT/shop-frontend.pid")" 2>/dev/null || true
  rm -f "$PID_ROOT/shop-frontend.pid"
}

cleanup_all() {
  echo ""
  echo "[dev-all] stopping..."
  shop_fe_cleanup
  shop_be_cleanup
  if [[ "${DEV_ALL_SKIP_HELPER:-0}" != "1" ]]; then
    (cd "$HELPER" && ./local_start.sh --stop) || true
  fi
  echo "[dev-all] stopped."
}
trap cleanup_all EXIT INT TERM

if [[ ! -f "$HELPER/.env" ]] && [[ -f "$HELPER/.env.example" ]] && [[ "${DEV_ALL_SKIP_HELPER:-0}" != "1" ]]; then
  echo "[dev-all] course-helper/.env missing — copied from .env.example (add model API keys)"
  cp "$HELPER/.env.example" "$HELPER/.env"
fi

if [[ "${DEV_ALL_SKIP_DB:-0}" != "1" ]]; then
  echo "[dev-all] Postgres (docker) ..."
  (cd "$SHOP" && ./scripts/local.sh db)
else
  echo "[dev-all] DEV_ALL_SKIP_DB=1 — skipping Docker Postgres"
fi

if [[ "${DEV_ALL_SKIP_HELPER:-0}" != "1" ]]; then
  if [[ ! -d "$HELPER/backend/.venv" ]]; then
    echo "[dev-all] Initializing helper venv / npm ..."
    (cd "$HELPER" && ./local_start.sh --init)
  fi
  echo "[dev-all] Course Helper (background) ..."
  (cd "$HELPER" && ./local_start.sh --bg)
fi

echo "[dev-all] Spring Boot :8081 ..."
(cd "$SHOP/backend" && mvn -q spring-boot:run) &
echo $! > "$PID_ROOT/shop-backend.pid"

echo "[dev-all] Shop frontend :5173 ..."
if [[ ! -d "$SHOP/frontend/node_modules" ]]; then
  (cd "$SHOP/frontend" && npm install)
fi
(cd "$SHOP/frontend" && npm run dev) &
echo $! > "$PID_ROOT/shop-frontend.pid"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Store:  http://localhost:5173"
echo "  Widget: http://localhost:5174/widget"
echo "  API:    http://localhost:8081"
echo "  Helper: http://localhost:8000/api/health"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Ctrl+C stops all processes (including helper)"
echo ""

wait
