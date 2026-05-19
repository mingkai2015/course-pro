#!/usr/bin/env bash
#
# Education AI Assistant — EC2 部署快捷脚本
#
# 封装 deploy_ec2.py，提供简洁的命令行入口。
#
# Usage:
#   ./ec2_deploy.sh              # 部署最新代码到已有实例
#   ./ec2_deploy.sh full         # 完整部署：创建 EC2 + 部署应用
#   ./ec2_deploy.sh dry-run      # 预览，不实际执行
#   ./ec2_deploy.sh destroy      # 销毁实例
#   ./ec2_deploy.sh logs         # 查看远程日志
#   ./ec2_deploy.sh ssh          # SSH 登录远程实例
#   ./ec2_deploy.sh status       # 查看远程容器状态
#   ./ec2_deploy.sh restart      # 重启远程容器
#   ./ec2_deploy.sh index        # 重新索引文档
#

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env"

# ── 从 .env 读取变量 ──────────────────────────────────────────

load_env() {
    if [[ ! -f "$ENV_FILE" ]]; then
        echo "❌ 未找到 .env 文件: $ENV_FILE"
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
        echo "❌ EC2_HOST 未设置，请在 .env 中配置"
        exit 1
    fi
}

# ── 命令 ──────────────────────────────────────────────────────

cmd_deploy() {
    echo "🚀 部署最新代码到 ${EC2_HOST}..."
    python3 "$SCRIPT_DIR/deploy_ec2.py" --deploy-only
}

cmd_full() {
    echo "🚀 完整部署（创建 EC2 + 部署应用）..."
    python3 "$SCRIPT_DIR/deploy_ec2.py"
}

cmd_dry_run() {
    echo "📋 预览模式..."
    python3 "$SCRIPT_DIR/deploy_ec2.py" --deploy-only --dry-run
}

cmd_destroy() {
    python3 "$SCRIPT_DIR/deploy_ec2.py" --destroy
}

cmd_logs() {
    require_host
    echo "📋 查看远程日志 (Ctrl+C 退出)..."
    ssh_cmd "cd ~/app && docker compose logs -f --tail=100"
}

cmd_ssh() {
    require_host
    echo "🔗 SSH 登录 ${EC2_USER}@${EC2_HOST}..."
    ssh -i "$SSH_KEY" -o StrictHostKeyChecking=no "${EC2_USER}@${EC2_HOST}"
}

cmd_status() {
    require_host
    echo "📊 远程容器状态："
    ssh_cmd "cd ~/app && docker compose ps && echo '---' && curl -sf http://localhost:80/api/health 2>/dev/null || echo '⚠️  API 未就绪'"
}

cmd_restart() {
    require_host
    echo "🔄 重启远程容器..."
    ssh_cmd "cd ~/app && docker compose down && docker compose up -d"
    echo ""
    sleep 5
    cmd_status
}

cmd_index() {
    require_host
    echo "📚 重新索引文档..."
    ssh_cmd "curl -sf -X POST http://localhost:80/api/index -H 'Content-Type: application/json' -d '{\"reset\": true}'"
    echo ""
}

cmd_help() {
    cat <<'EOF'
Education AI Assistant — EC2 部署工具

Usage: ./ec2_deploy.sh [command]

Commands:
  (无参数)    部署最新代码到已有实例 (--deploy-only)
  full        完整部署：创建 EC2 + 部署应用
  dry-run     预览部署内容，不实际执行
  destroy     销毁 EC2 实例
  logs        查看远程容器日志
  ssh         SSH 登录远程实例
  status      查看远程容器运行状态
  restart     重启远程容器
  index       重新索引知识库文档
  help        显示此帮助信息

配置项从项目根目录 .env 文件读取 (EC2_HOST, SSH_KEY 等)。
EOF
}

# ── 入口 ──────────────────────────────────────────────────────

case "${1:-}" in
    full)       cmd_full ;;
    dry-run)    cmd_dry_run ;;
    destroy)    cmd_destroy ;;
    logs)       cmd_logs ;;
    ssh)        cmd_ssh ;;
    status)     cmd_status ;;
    restart)    cmd_restart ;;
    index)      cmd_index ;;
    help|-h|--help) cmd_help ;;
    "")         cmd_deploy ;;
    *)
        echo "❌ 未知命令: $1"
        echo ""
        cmd_help
        exit 1
        ;;
esac
