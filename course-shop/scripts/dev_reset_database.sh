#!/usr/bin/env bash
# Drop public schema in courseshop DB (all data + Flyway history). Dev only.
set -euo pipefail
#!/usr/bin/env bash
# Drop courseshop  public （ + Flyway ）。
#  Spring Boot  V1…Vn migrations。
# /，「」。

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

echo "Done. Restart the backend（ docker compose up app），Flyway will re-run Flyway。"
