#!/usr/bin/env bash
# 清空 courseshop 库中 public 结构（所有业务数据 + Flyway 历史表一并删掉）。
# 下次启动 Spring Boot 时会从零执行 V1…Vn 迁移。
# 仅用于本地/开发，确认「数据可以随意清理」时使用。

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

run_psql() {
  psql -v ON_ERROR_STOP=1 "$@"
}

SQL_RESET=$(cat <<'SQL'
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;
SQL
)

if [[ "${USE_DOCKER:-}" == "1" ]]; then
  echo "Using docker compose service 'db'..."
  docker compose exec -T db psql -U "${PGUSER:-courseshop}" -d "${PGDATABASE:-courseshop}" -v ON_ERROR_STOP=1 <<<"$SQL_RESET"
else
  export PGHOST="${PGHOST:-localhost}"
  export PGPORT="${PGPORT:-5433}"
  export PGUSER="${PGUSER:-courseshop}"
  export PGPASSWORD="${PGPASSWORD:-courseshop_dev_password}"
  export PGDATABASE="${PGDATABASE:-courseshop}"
  echo "Using psql: ${PGUSER}@${PGHOST}:${PGPORT}/${PGDATABASE}"
  run_psql <<<"$SQL_RESET"
fi

echo "Done. 请重新启动后端（或 docker compose up app），Flyway 将重新建库。"
