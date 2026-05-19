#!/usr/bin/env bash
# Education AI Assistant — EC2 deploy helper (wraps deploy_ec2.py)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env"

load_env() {
  if [[ ! -f "$ENV_FILE" ]]; then
    echo "Missing .env: $ENV_FILE"
    exit 1
  fi
  while IFS='=' read -r key value; do
    key=$(echo "$key" | xargs)
    value=$(echo "$value" | xargs)
    [[ -z "$key" || "$key" == \#* ]] && continue
    export "$key=$value" 2>/dev/null || true
  done < "$ENV_FILE"
}

load_env
EC2_HOST="${EC2_HOST:-}"
EC2_USER="${EC2_USER:-ubuntu}"
SSH_KEY="${SSH_KEY:-~/.ssh/education-ai-key.pem}"
SSH_KEY="${SSH_KEY/#\~/$HOME}"

ssh_cmd() {
  ssh -i "$SSH_KEY" -o StrictHostKeyChecking=no -o ConnectTimeout=15 "${EC2_USER}@${EC2_HOST}" "$@"
}

require_host() {
  if [[ -z "$EC2_HOST" ]]; then
    echo "EC2_HOST not set in .env"
    exit 1
  fi
}

case "${1:-}" in
  full) python3 "$SCRIPT_DIR/deploy_ec2.py" ;;
  dry-run) python3 "$SCRIPT_DIR/deploy_ec2.py" --deploy-only --dry-run ;;
  destroy) python3 "$SCRIPT_DIR/deploy_ec2.py" --destroy ;;
  logs) require_host; ssh_cmd "cd ~/app && docker compose logs -f --tail=100" ;;
  ssh) require_host; ssh -i "$SSH_KEY" -o StrictHostKeyChecking=no "${EC2_USER}@${EC2_HOST}" ;;
  status)
    require_host
    ssh_cmd "cd ~/app && docker compose ps && curl -sf http://localhost:80/api/health || echo 'API not ready'"
    ;;
  restart)
    require_host
    ssh_cmd "cd ~/app && docker compose down && docker compose up -d"
    ;;
  index)
    require_host
    ssh_cmd "curl -sf -X POST http://localhost:80/api/index -H 'Content-Type: application/json' -d '{\"reset\": true}'"
    ;;
  help|-h|--help)
    cat <<'EOF'
Usage: ./ec2_deploy.sh [command]
  (default)  deploy to existing instance
  full       create EC2 + deploy
  dry-run    preview only
  destroy    tear down instance
  logs|ssh|status|restart|index
EOF
    ;;
  "") python3 "$SCRIPT_DIR/deploy_ec2.py" --deploy-only ;;
  *) echo "Unknown command: $1"; exit 1 ;;
esac
