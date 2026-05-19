#!/usr/bin/env bash
# Local dev helpers for course-shop (from repo root: course-pro/course-shop/).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ -f "${ROOT}/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "${ROOT}/.env"
  set +a
fi

export DB_PASSWORD="${DB_PASSWORD:-courseshop_dev_password}"
# DESIGN: JWT secret ≥ 32 bytes; safe default for localhost only.
export JWT_SECRET="${JWT_SECRET:-course-shop-local-dev-jwt-secret-32b!!}"
export SPRING_DATASOURCE_URL="${SPRING_DATASOURCE_URL:-jdbc:postgresql://localhost:5433/courseshop}"
export SPRING_DATASOURCE_USERNAME="${SPRING_DATASOURCE_USERNAME:-courseshop}"
export SPRING_DATASOURCE_PASSWORD="${SPRING_DATASOURCE_PASSWORD:-$DB_PASSWORD}"

# Silence compose interpolation warnings for vars only used by the app service image.
export STRIPE_SECRET_KEY="${STRIPE_SECRET_KEY:-}"
export STRIPE_WEBHOOK_SECRET="${STRIPE_WEBHOOK_SECRET:-}"

ensure_docker_daemon() {
  if [[ "${VERIFY_SKIP_DOCKER:-0}" == "1" ]]; then
    return 0
  fi
  if docker info >/dev/null 2>&1; then
    return 0
  fi
  if [[ "${LOCAL_NO_DOCKER_AUTOSTART:-0}" == "1" ]]; then
    echo "[local] Docker is not running and LOCAL_NO_DOCKER_AUTOSTART=1 — start Docker manually or use VERIFY_SKIP_DOCKER=1." >&2
    exit 2
  fi

  echo "[local] Docker daemon not responding — trying to launch it..."
  local os
  os="$(uname -s)"
  case "${os}" in
    Darwin)
      if command -v colima >/dev/null 2>&1; then
        if ! colima status >/dev/null 2>&1; then
          echo "[local] macOS: starting Colima..."
          colima start
        else
          echo "[local] macOS: Colima already running."
        fi
      elif [[ -d "/Applications/Docker.app" ]]; then
        echo "[local] macOS: opening Docker Desktop (wait up to LOCAL_DOCKER_WAIT_SEC, default 180s)..."
        open -ga Docker 2>/dev/null || open -a Docker
      else
        echo "[local] macOS: no Docker Desktop (~/Applications Docker.app?) or Colima found — install one or VERIFY_SKIP_DOCKER=1." >&2
        exit 2
      fi
      ;;
    Linux)
      if command -v colima >/dev/null 2>&1; then
        echo "[local] Starting Colima..."
        colima start
      else
        echo "[local] Docker not running — on Linux install/start Docker Engine or Colima, or set VERIFY_SKIP_DOCKER=1." >&2
        exit 2
      fi
      ;;
    *)
      echo "[local] Docker not running on OS=${os}; start Docker manually or VERIFY_SKIP_DOCKER=1." >&2
      exit 2
      ;;
  esac

  local max="${LOCAL_DOCKER_WAIT_SEC:-180}"
  local elapsed=0
  while [[ "${elapsed}" -lt "${max}" ]]; do
    if docker info >/dev/null 2>&1; then
      echo "[local] Docker daemon is ready (waited ${elapsed}s)."
      return 0
    fi
    sleep 2
    elapsed=$((elapsed + 2))
  done

  echo "[local] Timed out after ${max}s — open Docker Desktop (or adjust LOCAL_DOCKER_WAIT_SEC) and retry." >&2
  exit 2
}

wait_for_postgres_docker() {
  echo "[local] Waiting for Postgres (docker compose exec pg_isready)..."
  local i
  for i in $(seq 1 60); do
    if docker compose exec -T db pg_isready -U courseshop -d courseshop >/dev/null 2>&1; then
      echo "[local] Postgres is ready."
      return 0
    fi
    sleep 1
  done
  echo "[local] ERROR: Postgres did not become ready in time." >&2
  return 1
}

wait_for_pg_port() {
  local host="${VERIFY_PG_HOST:-127.0.0.1}"
  local port="${VERIFY_PG_PORT:-5433}"
  echo "[local] Waiting for TCP ${host}:${port} ..."
  local i
  for i in $(seq 1 60); do
    if command -v nc >/dev/null 2>&1; then
      if nc -z "${host}" "${port}" >/dev/null 2>&1; then
        echo "[local] Port is open."
        return 0
      fi
    else
      if (echo >/dev/tcp/"${host}"/"${port}") 2>/dev/null; then
        echo "[local] Port is open."
        return 0
      fi
    fi
    sleep 1
  done
  echo "[local] ERROR: ${host}:${port} not reachable (install nc or use bash with /dev/tcp)." >&2
  return 1
}

ensure_db() {
  if [[ "${VERIFY_SKIP_DOCKER:-0}" == "1" ]]; then
    echo "[local] VERIFY_SKIP_DOCKER=1 — not starting Docker; assuming Postgres at ${SPRING_DATASOURCE_URL}"
    wait_for_pg_port
    return 0
  fi
  ensure_docker_daemon
  docker compose up -d db
  wait_for_postgres_docker
}

cmd_db() {
  if [[ "${VERIFY_SKIP_DOCKER:-0}" == "1" ]]; then
    echo "[local] VERIFY_SKIP_DOCKER=1 — use PostgreSQL yourself; this command expects Docker db." >&2
    exit 1
  fi
  ensure_docker_daemon
  docker compose up -d db
  wait_for_postgres_docker
}

cmd_backend() {
  echo "[local] Starting Spring Boot on :8081 ..."
  cd "${ROOT}/backend"
  mvn -q spring-boot:run
}

# ── Stripe CLI webhook forwarder ─────────────────────────────
# Forwards Stripe events to local Spring Boot.
# Requires: brew install stripe/stripe-cli/stripe && stripe login
cmd_stripe() {
  local stripe_bin
  stripe_bin="$(command -v stripe 2>/dev/null || true)"
  if [[ -z "${stripe_bin}" ]]; then
    echo "[local] ERROR: Stripe CLI not found. Install: brew install stripe/stripe-cli/stripe" >&2
    exit 1
  fi

  echo "[local] Starting Stripe webhook forwarder → http://localhost:8081/api/payments/webhook/stripe"
  echo "[local] Copy the 'whsec_...' secret to course-shop/.env as STRIPE_WEBHOOK_SECRET if different."
  "${stripe_bin}" listen --forward-to http://localhost:8081/api/payments/webhook/stripe
}

cmd_up() {
  ensure_db
  cmd_backend
}

resolve_java_bin() {
  _java_try() {
    local j="$1"
    [[ -x "${j}" ]] || return 1
    # Skip macOS stub at /usr/bin/java unless it runs -version (real JDK installs PATH java later anyway).
    if "${j}" -version >/dev/null 2>&1; then
      echo "${j}"
      return 0
    fi
    return 1
  }

  local candidates=()
  [[ -n "${JAVA_HOME:-}" ]] && candidates+=("${JAVA_HOME}/bin/java")
  if [[ "$(uname -s)" == "Darwin" && -x /usr/libexec/java_home ]]; then
    local h
    h="$(/usr/libexec/java_home 2>/dev/null || true)"
    [[ -n "${h}" ]] && candidates+=("${h}/bin/java")
  fi
  local line home rt mvnv
  mvnv="$(cd "${ROOT}/backend" && mvn -v 2>/dev/null || true)"
  line="$(echo "${mvnv}" | grep -i '^Java home:' | head -1 || true)"
  home="$(echo "${line}" | sed -E 's/.*[Jj]ava [Hh]ome:[[:space:]]*//' | sed 's/[[:space:]]*$//')"
  [[ -n "${home}" ]] && candidates+=("${home}/bin/java")
  rt="$(echo "${mvnv}" | grep -i '^Java version:' | head -1 | sed -E 's/.*runtime:[[:space:]]*//' | sed 's/[[:space:]]*$//')"
  [[ -n "${rt}" ]] && candidates+=("${rt}/bin/java")
  command -v java >/dev/null 2>&1 && candidates+=("$(command -v java)")

  local j seen=""
  for j in "${candidates[@]}"; do
    [[ "${seen}" == *"|${j}|"* ]] && continue
    seen="${seen}|${j}|"
    if _java_try "${j}"; then
      return 0
    fi
  done

  echo "[local] ERROR: no usable JDK (install Temurin/OpenJDK 17+; macOS: brew install openjdk@17 and export JAVA_HOME)." >&2
  exit 1
}

cmd_verify() {
  echo "[local] verify: Postgres + packaged JAR + GET /api/health"
  ensure_db

  cd "${ROOT}/backend"
  mvn -q package -DskipTests
  local jars
  jars="$(ls target/course-shop-*.jar 2>/dev/null | grep -v 'sources' || true)"
  local jar
  jar="$(echo "${jars}" | head -1)"
  if [[ -z "${jar}" ]] || [[ ! -f "${jar}" ]]; then
    echo "[local] ERROR: JAR not found under backend/target/" >&2
    exit 1
  fi

  local java_bin
  java_bin="$(resolve_java_bin)"
  "${java_bin}" -jar "${jar}" >/tmp/course-shop-verify.log 2>&1 &
  local pid=$!
  cleanup() { kill "${pid}" 2>/dev/null || true; wait "${pid}" 2>/dev/null || true; }
  trap cleanup EXIT

  echo "[local] Backend PID ${pid}, logs: /tmp/course-shop-verify.log"
  local body=""
  local n
  for n in $(seq 1 120); do
    body="$(curl -sf --connect-timeout 2 "http://127.0.0.1:8081/api/health" || true)"
    if [[ -n "${body}" ]] && echo "${body}" | grep -q UP; then
      echo "[local] OK /api/health:"
      echo "${body}"
      exit 0
    fi
    sleep 1
  done

  echo "[local] FAILED: /api/health not reachable. Last log lines:" >&2
  tail -80 /tmp/course-shop-verify.log >&2 || true
  exit 1
}

case "${1:-}" in
  db) cmd_db ;;
  backend) cmd_backend ;;
  up) cmd_up ;;
  verify) cmd_verify ;;
  stripe) cmd_stripe ;;
  *)
    cat <<'EOF'
Usage: ./scripts/local.sh <command>

Commands:
  db       Start Postgres only (Docker, host port 5433)
  backend  Run Spring Boot (Postgres already at SPRING_DATASOURCE_URL)
  up       Auto-start Docker if needed → db → backend (foreground)
  verify   Auto-start Docker if needed → db → mvn package → java -jar → curl /api/health
  stripe   Start Stripe CLI webhook forwarder → localhost:8081 (separate terminal)

Recharge (wallet top-up) — local dev flow:
  Terminal 1:  ./scripts/local.sh up          # Spring Boot + Postgres
  Terminal 2:  ./scripts/local.sh stripe      # Stripe webhook forwarder
  Browser:     http://localhost:5173/wallet    # Click 充值, use test card 4242 4242 4242 4242

Stripe test cards:
  4242 4242 4242 4242  — Visa, always succeeds
  4000 0000 0000 3220  — 3D Secure required
  4000 0000 0000 9995  — Always declined (insufficient funds)
  Any future expiry, any 3-digit CVC, any postal code.

Docker:
  • If daemon is down, macOS tries: open Docker Desktop; Linux (Colima): colima start
  • Disable auto-start: LOCAL_NO_DOCKER_AUTOSTART=1
  • Longer boot wait (default 180s): LOCAL_DOCKER_WAIT_SEC=300
  • No Docker at all but Postgres on 5433: VERIFY_SKIP_DOCKER=1

Also:
  JWT_SECRET (default localhost-only placeholder, ≥32 chars)
  DB_PASSWORD / SPRING_DATASOURCE_* (defaults match docker-compose db)
  VERIFY_PG_HOST / VERIFY_PG_PORT when VERIFY_SKIP_DOCKER=1
EOF
    exit 1
    ;;
esac
