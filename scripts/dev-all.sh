#!/usr/bin/env bash
# 一键启动：商城 Postgres（Docker）+ Spring(8081) + 商城前端(5173) + Helper(8000/5174)
# 用法（仓库根目录 course-pro）:
#   ./scripts/dev-all.sh
# 环境变量:
#   DEV_ALL_SKIP_DB=1     已自述有 Postgres 在 5433 时跳过 docker
#   DEV_ALL_SKIP_HELPER=1 不启动 Course Helper
# 停止: 本终端 Ctrl+C（会尝试结束子进程）；Helper 另可用 course-helper/./local_start.sh --stop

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
  echo "[dev-all] 未找到 course-helper/.env，从 .env.example 复制（请稍后填入模型 API Key）"
  cp "$HELPER/.env.example" "$HELPER/.env"
fi

if [[ "${DEV_ALL_SKIP_DB:-0}" != "1" ]]; then
  echo "[dev-all] Postgres (docker) ..."
  (cd "$SHOP" && ./scripts/local.sh db)
else
  echo "[dev-all] DEV_ALL_SKIP_DB=1 — 跳过 Docker Postgres"
fi

if [[ "${DEV_ALL_SKIP_HELPER:-0}" != "1" ]]; then
  if [[ ! -d "$HELPER/backend/.venv" ]]; then
    echo "[dev-all] Helper 初始化 venv / npm ..."
    (cd "$HELPER" && ./local_start.sh --init)
  fi
  echo "[dev-all] Course Helper (background) ..."
  (cd "$HELPER" && ./local_start.sh --bg)
fi

echo "[dev-all] Spring Boot :8081 ..."
(cd "$SHOP/backend" && mvn -q spring-boot:run) &
echo $! > "$PID_ROOT/shop-backend.pid"

echo "[dev-all] 商城前端 :5173 ..."
if [[ ! -d "$SHOP/frontend/node_modules" ]]; then
  (cd "$SHOP/frontend" && npm install)
fi
(cd "$SHOP/frontend" && npm run dev) &
echo $! > "$PID_ROOT/shop-frontend.pid"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  商城:   http://localhost:5173"
echo "  助手:   http://localhost:5174/widget"
echo "  API:    http://localhost:8081"
echo "  Helper: http://localhost:8000/api/health"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  本窗口 Ctrl+C 将停止上述进程（含 Helper）"
echo ""

wait
