#!/usr/bin/env python3
"""
Education AI Assistant — One-Click AWS EC2 Deployment (boto3)

Usage:
    python3 deploy_ec2.py                   # Full deploy: create EC2 + deploy app
    python3 deploy_ec2.py --deploy-only     # Deploy to existing instance (set EC2_HOST)
    python3 deploy_ec2.py --dry-run         # Preview without executing
    python3 deploy_ec2.py --destroy         # Terminate instance + cleanup

Prerequisites:
    pip install boto3

    AWS credentials (pick one):
    - ``aws configure``  → writes ~/.aws/credentials
    - Export AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY in the shell
    - Or set the same keys in the project root .env (see .env.example);
      deploy_ec2.py loads them into the environment before boto3 runs.
"""

from __future__ import annotations

import argparse
import os
import secrets
import string
import subprocess
import sys
import textwrap
import time

# ============================================================
# >>>>>>>>>>>  USER CONFIGURATION  <<<<<<<<<<<<<
# ============================================================

def _build_config() -> dict:
    """Build config by reading from root .env with sensible defaults."""
    env = _load_root_env()
    return {
        # ---------- AWS ----------
        "AWS_REGION": env.get("AWS_REGION", "ca-central-1"),
        "INSTANCE_TYPE": env.get("AWS_INSTANCE_TYPE", "t3.micro"),
        "VOLUME_SIZE_GB": int(env.get("AWS_VOLUME_SIZE_GB", "30")),
        "KEY_PAIR_NAME": env.get("AWS_KEY_PAIR_NAME", "education-ai-key"),
        "SSH_KEY_PATH": env.get("SSH_KEY", ""),

        # ---------- Instance ----------
        "INSTANCE_NAME": env.get("AWS_INSTANCE_NAME", "education-ai-assistant"),
        "SECURITY_GROUP_NAME": env.get("AWS_SECURITY_GROUP_NAME", "education-ai-sg"),

        # ---------- Existing Instance (--deploy-only) ----------
        "EC2_HOST": env.get("EC2_HOST", ""),
        "EC2_USER": env.get("EC2_USER", "ubuntu"),
        "EC2_INSTANCE_ID": "",

        # ---------- App Settings (Production) ----------
        "ADMIN_PASSWORD": env.get("ADMIN_PASSWORD", "admin123"),
        "ADMIN_JWT_SECRET": "",
        "DOMAIN": env.get("DOMAIN", ""),
        "ENABLE_HTTPS": env.get("ENABLE_HTTPS", "false").lower() == "true",
    }


PROJECT_DIR = os.path.dirname(os.path.abspath(__file__))


def _load_root_env() -> dict[str, str]:
    """Load variables from the root .env file."""
    env_path = os.path.join(PROJECT_DIR, ".env")
    vals: dict[str, str] = {}
    if os.path.isfile(env_path):
        with open(env_path) as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#"):
                    continue
                if "=" in line:
                    k, v = line.split("=", 1)
                    vals[k.strip()] = v.strip()
    return vals


def _apply_aws_env_from_dotenv() -> None:
    """Copy AWS credential / region vars from root .env into os.environ.

    boto3 reads credentials in this order: env vars → ~/.aws/credentials → IAM role.
    If you prefer not to use ``aws configure``, set these in .env (gitignored).
    """
    env = _load_root_env()
    for key in (
        "AWS_ACCESS_KEY_ID",
        "AWS_SECRET_ACCESS_KEY",
        "AWS_SESSION_TOKEN",
        "AWS_DEFAULT_REGION",
    ):
        val = (env.get(key) or "").strip()
        if val:
            os.environ[key] = val


CONFIG = _build_config()

RSYNC_EXCLUDES = [
    ".git",
    "backend/.venv",
    "backend/data",
    "frontend/node_modules",
    "frontend/dist",
    "enterprise-level-rag",
    "__pycache__",
    "*.pyc",
    ".env",
    "REFACTOR_PLAN.md",
]


def _secret(length: int = 40) -> str:
    return "".join(secrets.choice(string.ascii_letters + string.digits) for _ in range(length))


def _ssh_base(cfg: dict) -> list[str]:
    parts = [
        "ssh", "-i", os.path.expanduser(cfg["SSH_KEY_PATH"]),
        "-o", "StrictHostKeyChecking=no",
        "-o", "ConnectTimeout=15",
        f"{cfg['EC2_USER']}@{cfg['EC2_HOST']}",
    ]
    return parts


def run_remote(cfg: dict, cmd: str, desc: str = "", check: bool = True) -> subprocess.CompletedProcess:
    if desc:
        print(f"\n🔧 {desc}")
    full = _ssh_base(cfg) + [cmd]
    result = subprocess.run(full, capture_output=True, encoding="utf-8", errors="replace")
    if result.returncode != 0:
        if result.stderr.strip():
            for line in result.stderr.strip().split("\n"):
                print(f"   ⚠️  {line}")
        if check:
            print(f"   Exit code: {result.returncode}")
    return result


def run_local(cmd: str, desc: str = "", check: bool = True, **kwargs) -> subprocess.CompletedProcess:
    if desc:
        print(f"\n🔧 {desc}")
    result = subprocess.run(
        cmd, shell=True, capture_output=True,
        encoding="utf-8", errors="replace", **kwargs,
    )
    if result.returncode != 0 and check:
        if result.stderr.strip():
            print(f"   ⚠️  {result.stderr.strip()[:500]}")
    return result


# ── boto3: Infrastructure ────────────────────────────────────

def find_ubuntu_ami(ec2_client) -> str:
    """Find the latest Ubuntu 24.04 AMD64 AMI."""
    resp = ec2_client.describe_images(
        Owners=["099720109477"],  # Canonical
        Filters=[
            {"Name": "name", "Values": ["ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*"]},
            {"Name": "state", "Values": ["available"]},
            {"Name": "architecture", "Values": ["x86_64"]},
        ],
    )
    images = sorted(resp["Images"], key=lambda x: x["CreationDate"], reverse=True)
    if not images:
        print("❌ No Ubuntu 24.04 AMI found in this region.")
        sys.exit(1)
    ami = images[0]
    print(f"   AMI: {ami['ImageId']} ({ami['Name'][:60]})")
    return ami["ImageId"]


def ensure_security_group(ec2_client, cfg: dict) -> str:
    """Create or reuse the security group."""
    sg_name = cfg["SECURITY_GROUP_NAME"]
    try:
        resp = ec2_client.describe_security_groups(
            Filters=[{"Name": "group-name", "Values": [sg_name]}],
        )
        if resp["SecurityGroups"]:
            sg_id = resp["SecurityGroups"][0]["GroupId"]
            print(f"   Reusing security group: {sg_id} ({sg_name})")
            return sg_id
    except Exception:
        pass

    # Get default VPC
    vpcs = ec2_client.describe_vpcs(Filters=[{"Name": "is-default", "Values": ["true"]}])
    vpc_id = vpcs["Vpcs"][0]["VpcId"]

    sg = ec2_client.create_security_group(
        GroupName=sg_name,
        Description="Education AI Assistant - HTTP/HTTPS/SSH",
        VpcId=vpc_id,
    )
    sg_id = sg["GroupId"]

    ec2_client.authorize_security_group_ingress(
        GroupId=sg_id,
        IpPermissions=[
            {"IpProtocol": "tcp", "FromPort": 22, "ToPort": 22, "IpRanges": [{"CidrIp": "0.0.0.0/0", "Description": "SSH"}]},
            {"IpProtocol": "tcp", "FromPort": 80, "ToPort": 80, "IpRanges": [{"CidrIp": "0.0.0.0/0", "Description": "HTTP"}]},
            {"IpProtocol": "tcp", "FromPort": 443, "ToPort": 443, "IpRanges": [{"CidrIp": "0.0.0.0/0", "Description": "HTTPS"}]},
        ],
    )
    print(f"   Created security group: {sg_id}")
    return sg_id


def ensure_key_pair(ec2_client, cfg: dict) -> str:
    """Create or reuse key pair. Returns local path to the .pem file."""
    kp_name = cfg["KEY_PAIR_NAME"]

    # If user provided an explicit key path, just use it
    if cfg["SSH_KEY_PATH"]:
        path = os.path.expanduser(cfg["SSH_KEY_PATH"])
        if os.path.isfile(path):
            print(f"   Using existing key: {path}")
            return path

    # Check if key pair exists in AWS
    try:
        ec2_client.describe_key_pairs(KeyNames=[kp_name])
        pem_path = os.path.expanduser(f"~/.ssh/{kp_name}.pem")
        if os.path.isfile(pem_path):
            print(f"   Key pair exists: {kp_name} → {pem_path}")
            return pem_path
        print(f"   ⚠️  Key pair '{kp_name}' exists in AWS but .pem not found locally at {pem_path}")
        print(f"       Set SSH_KEY_PATH in CONFIG or delete the key pair from AWS Console.")
        sys.exit(1)
    except ec2_client.exceptions.ClientError:
        pass

    # Create new key pair
    resp = ec2_client.create_key_pair(KeyName=kp_name, KeyType="rsa", KeyFormat="pem")
    pem_path = os.path.expanduser(f"~/.ssh/{kp_name}.pem")
    os.makedirs(os.path.dirname(pem_path), exist_ok=True)
    with open(pem_path, "w") as f:
        f.write(resp["KeyMaterial"])
    os.chmod(pem_path, 0o400)
    print(f"   Created key pair: {kp_name} → {pem_path}")
    return pem_path


def launch_instance(ec2_client, cfg: dict, ami_id: str, sg_id: str) -> tuple[str, str]:
    """Launch EC2 instance. Returns (instance_id, public_ip)."""
    resp = ec2_client.run_instances(
        ImageId=ami_id,
        InstanceType=cfg["INSTANCE_TYPE"],
        KeyName=cfg["KEY_PAIR_NAME"],
        MinCount=1,
        MaxCount=1,
        SecurityGroupIds=[sg_id],
        BlockDeviceMappings=[{
            "DeviceName": "/dev/sda1",
            "Ebs": {"VolumeSize": cfg["VOLUME_SIZE_GB"], "VolumeType": "gp3", "DeleteOnTermination": True},
        }],
        TagSpecifications=[{
            "ResourceType": "instance",
            "Tags": [{"Key": "Name", "Value": cfg["INSTANCE_NAME"]}],
        }],
    )
    instance_id = resp["Instances"][0]["InstanceId"]
    print(f"   Launched: {instance_id}")

    # Wait for running
    print("   Waiting for instance to start...", end="", flush=True)
    waiter = ec2_client.get_waiter("instance_running")
    waiter.wait(InstanceIds=[instance_id])
    print(" ✓")

    # Wait for status checks
    print("   Waiting for status checks...", end="", flush=True)
    waiter = ec2_client.get_waiter("instance_status_ok")
    waiter.wait(InstanceIds=[instance_id])
    print(" ✓")

    desc = ec2_client.describe_instances(InstanceIds=[instance_id])
    public_ip = desc["Reservations"][0]["Instances"][0].get("PublicIpAddress", "")
    if not public_ip:
        print("   ⚠️  No public IP assigned. Ensure the subnet has auto-assign public IP enabled.")
        sys.exit(1)

    print(f"   Public IP: {public_ip}")
    return instance_id, public_ip


def find_existing_instance(ec2_client, cfg: dict) -> tuple[str, str] | None:
    """Find a running instance by name tag."""
    resp = ec2_client.describe_instances(Filters=[
        {"Name": "tag:Name", "Values": [cfg["INSTANCE_NAME"]]},
        {"Name": "instance-state-name", "Values": ["running"]},
    ])
    for res in resp["Reservations"]:
        for inst in res["Instances"]:
            return inst["InstanceId"], inst.get("PublicIpAddress", "")
    return None


# ── App Deployment ────────────────────────────────────────────

def build_production_env(cfg: dict, public_ip: str) -> str:
    """Generate the production .env file content.

    Reads API keys and model settings from the root .env file
    so no secrets are hardcoded in this script.
    """
    env = _load_root_env()

    host = cfg["DOMAIN"] or public_ip
    scheme = "https" if cfg["ENABLE_HTTPS"] else "http"
    jwt_secret = cfg["ADMIN_JWT_SECRET"] or _secret(40)
    cors = f"{scheme}://{host},http://localhost:3000"

    provider = env.get("MODEL_PROVIDER", "anthropic")
    langchain_key = env.get("LANGCHAIN_API_KEY", "")
    langchain_tracing = "true" if langchain_key else "false"

    return textwrap.dedent(f"""\
        # === Model Provider ===
        MODEL_PROVIDER={provider}

        # === Anthropic ===
        ANTHROPIC_API_KEY={env.get("ANTHROPIC_API_KEY", "")}
        ANTHROPIC_BASE_URL={env.get("ANTHROPIC_BASE_URL", "https://api.anthropic.com")}
        ANTHROPIC_MODEL={env.get("ANTHROPIC_MODEL", "claude-sonnet-4-5-20250929")}
        LLM_TEMPERATURE={env.get("LLM_TEMPERATURE", "0.3")}
        SUPERVISOR_MODEL={env.get("SUPERVISOR_MODEL", "")}

        # === OpenAI ===
        OPENAI_API_KEY={env.get("OPENAI_API_KEY", "")}
        OPENAI_BASE_URL={env.get("OPENAI_BASE_URL", "https://api.openai.com/v1")}
        LLM_MODEL={env.get("LLM_MODEL", "gpt-4o-mini")}

        # === Embedding ===
        EMBEDDING_PROVIDER={env.get("EMBEDDING_PROVIDER", "local")}
        LOCAL_EMBEDDING_MODEL={env.get("LOCAL_EMBEDDING_MODEL", "BAAI/bge-small-zh-v1.5")}
        EMBEDDING_MODEL={env.get("EMBEDDING_MODEL", "text-embedding-3-small")}
        ANTHROPIC_EMBEDDING_MODEL={env.get("ANTHROPIC_EMBEDDING_MODEL", "text-embedding-3-small")}

        # === Qdrant ===
        QDRANT_URL=http://qdrant:6333
        QDRANT_API_KEY=
        VECTOR_COLLECTION_NAME=education_kb

        # === Documents ===
        DOCS_DIRECTORY=/app/docs
        CHUNK_SIZE=800
        CHUNK_OVERLAP=150

        # === Retrieval ===
        TOP_K=6
        SIMILARITY_THRESHOLD=0.65
        MULTI_QUERY_COUNT=3

        # === Agent Mode ===
        AGENT_MODE=true

        # === API ===
        API_HOST=0.0.0.0
        API_PORT=8000
        CORS_ORIGINS={cors}

        # === Database ===
        DATABASE_URL=sqlite+aiosqlite:///./data/admin.db

        # === Admin Auth ===
        ADMIN_JWT_SECRET={jwt_secret}
        ADMIN_DEFAULT_USERNAME=admin
        ADMIN_DEFAULT_PASSWORD={cfg["ADMIN_PASSWORD"]}

        # === LangSmith ===
        LANGCHAIN_TRACING_V2={langchain_tracing}
        LANGCHAIN_ENDPOINT=https://api.smith.langchain.com
        LANGCHAIN_API_KEY={langchain_key}
        LANGCHAIN_PROJECT={env.get("LANGCHAIN_PROJECT", "enterprise-rag")}

        # === Security ===
        SECURITY_GUARD_ENABLED=true
        LOG_LEVEL=INFO
    """)


def build_production_compose(cfg: dict) -> str:
    """Generate production docker-compose.yml (port 80 exposed)."""
    return textwrap.dedent("""\
        services:
          qdrant:
            image: qdrant/qdrant:latest
            restart: unless-stopped
            volumes:
              - qdrant_data:/qdrant/storage

          backend:
            build: ./backend
            restart: unless-stopped
            volumes:
              - ./docs:/app/docs
              - backend_data:/app/data
            env_file:
              - .env
            environment:
              - TZ=America/Toronto
            depends_on:
              - qdrant

          frontend:
            build: ./frontend
            restart: unless-stopped
            ports:
              - "80:3000"
            depends_on:
              - backend

        volumes:
          qdrant_data:
          backend_data:
    """)


REMOTE_SETUP_SCRIPT = r"""#!/bin/bash
set -e

echo "========================================"
echo "  Education AI Assistant — EC2 Setup"
echo "========================================"

# --- Swap (needed for t3.micro 1GB RAM) ---
if [ ! -f /swapfile ]; then
    echo "[0/4] Creating 2GB swap file..."
    sudo fallocate -l 2G /swapfile
    sudo chmod 600 /swapfile
    sudo mkswap /swapfile
    sudo swapon /swapfile
    echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
    echo "  Swap enabled: $(free -m | grep Swap | awk '{print $2}')MB"
else
    echo "[0/4] Swap OK: $(free -m | grep Swap | awk '{print $2}')MB"
fi

# --- Docker ---
if ! command -v docker &>/dev/null; then
    echo "[1/4] Installing Docker..."
    curl -fsSL https://get.docker.com | sh
    sudo systemctl enable docker && sudo systemctl start docker
    sudo usermod -aG docker $USER
else
    echo "[1/4] Docker OK: $(docker --version)"
fi

# --- Docker Compose ---
if ! docker compose version &>/dev/null 2>&1; then
    echo "[2/4] Installing Docker Compose..."
    sudo apt-get update -qq && sudo apt-get install -y -qq docker-compose-plugin 2>/dev/null || {
        COMPOSE_VER=$(curl -s https://api.github.com/repos/docker/compose/releases/latest | grep -oP '"tag_name":\s*"\K[^"]+')
        sudo mkdir -p /usr/local/lib/docker/cli-plugins
        sudo curl -SL "https://github.com/docker/compose/releases/download/${COMPOSE_VER}/docker-compose-$(uname -s)-$(uname -m)" \
            -o /usr/local/lib/docker/cli-plugins/docker-compose
        sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
    }
else
    echo "[2/4] Docker Compose OK: $(docker compose version)"
fi

# Ensure docker group
if ! docker info &>/dev/null 2>&1; then
    sudo usermod -aG docker $USER
    echo "⚠️  Added user to docker group. Re-running with newgrp..."
    exec sg docker "$0"
fi

# --- Build & Start ---
echo "[3/4] Building containers (first run downloads ~2GB, please wait)..."
cd ~/app
docker compose build --no-cache

echo "[4/4] Starting services..."
docker compose up -d

# --- Wait for health ---
echo ""
echo "Waiting for services to be ready..."
for i in $(seq 1 60); do
    if curl -sf http://localhost:80/api/health > /dev/null 2>&1; then
        echo "✅ All services healthy!"
        break
    fi
    if [ $i -eq 60 ]; then
        echo "⚠️  Services still starting. Check: docker compose logs -f"
    fi
    sleep 5
done

# --- Index documents ---
echo ""
echo "Indexing knowledge base documents..."
curl -sf -X POST http://localhost:80/api/index \
    -H 'Content-Type: application/json' \
    -d '{"reset": true}' | python3 -c "
import sys, json
try:
    d = json.load(sys.stdin)
    print(f'  Indexed: {d[\"documents_loaded\"]} docs → {d[\"chunks_created\"]} chunks ({d[\"elapsed_seconds\"]:.1f}s)')
except:
    print('  Indexing may still be in progress. Check logs.')
" 2>/dev/null || echo "  (Indexing request sent, check logs for completion)"

echo ""
docker compose ps
echo ""
echo "========================================"
echo "  ✅ Deployment Complete!"
echo "========================================"
"""


def deploy_app(cfg: dict, public_ip: str, dry_run: bool = False):
    """Upload project and start containers on the remote instance."""
    host = cfg["DOMAIN"] or public_ip
    scheme = "https" if cfg["ENABLE_HTTPS"] else "http"

    # Generate production configs
    env_content = build_production_env(cfg, public_ip)
    compose_content = build_production_compose(cfg)

    if dry_run:
        print("\n📋 [DRY RUN] Production .env:")
        print(env_content[:500] + "...")
        print("\n📋 [DRY RUN] Production docker-compose.yml:")
        print(compose_content)
        print(f"\n📋 Would deploy to: {cfg['EC2_USER']}@{public_ip}")
        return

    # Write temporary production files
    tmp_env = os.path.join(PROJECT_DIR, ".env.production")
    tmp_compose = os.path.join(PROJECT_DIR, "docker-compose.production.yml")

    with open(tmp_env, "w") as f:
        f.write(env_content)
    with open(tmp_compose, "w") as f:
        f.write(compose_content)

    try:
        # Wait for SSH
        print("\n⏳ Waiting for SSH to be ready...", end="", flush=True)
        for i in range(30):
            r = run_remote(cfg, "echo ok", check=False)
            if r.returncode == 0:
                print(" ✓")
                break
            time.sleep(5)
            print(".", end="", flush=True)
        else:
            print("\n❌ SSH connection timeout")
            sys.exit(1)

        # Create remote directory
        run_remote(cfg, "mkdir -p ~/app", desc="Creating remote app directory...")

        # Rsync project files
        exclude_args = " ".join(f"--exclude='{e}'" for e in RSYNC_EXCLUDES)
        key_path = os.path.expanduser(cfg["SSH_KEY_PATH"])

        rsync_cmd = (
            f"rsync -avz --delete {exclude_args} "
            f"-e 'ssh -i {key_path} -o StrictHostKeyChecking=no' "
            f"{PROJECT_DIR}/ {cfg['EC2_USER']}@{cfg['EC2_HOST']}:~/app/"
        )
        run_local(rsync_cmd, desc="Uploading project files (rsync)...")

        # Upload production .env and docker-compose
        scp_base = f"scp -i {key_path} -o StrictHostKeyChecking=no"
        run_local(f"{scp_base} {tmp_env} {cfg['EC2_USER']}@{cfg['EC2_HOST']}:~/app/.env",
                  desc="Uploading production .env...")
        run_local(f"{scp_base} {tmp_compose} {cfg['EC2_USER']}@{cfg['EC2_HOST']}:~/app/docker-compose.yml",
                  desc="Uploading production docker-compose.yml...")

        # Run setup script
        run_remote(cfg, REMOTE_SETUP_SCRIPT, desc="Running setup on EC2 (this takes 3-5 minutes)...")

        # Print result
        url = f"{scheme}://{host}"
        print(f"""
╔══════════════════════════════════════════════╗
║  ✅  Deployment Successful!                  ║
╠══════════════════════════════════════════════╣
║                                              ║
║  🌐 Frontend:   {url:<28s} ║
║  🔧 Admin:      {url + '/admin':<28s} ║
║  📡 API:        {url + '/api/health':<28s} ║
║                                              ║
║  👤 Admin Login:                             ║
║     Username: admin                          ║
║     Password: {cfg['ADMIN_PASSWORD']:<32s} ║
║                                              ║
║  📊 LangSmith:  smith.langchain.com          ║
║     Project:   enterprise-rag                ║
║                                              ║
╚══════════════════════════════════════════════╝

  SSH:  ssh -i {cfg['SSH_KEY_PATH']} {cfg['EC2_USER']}@{public_ip}
  Logs: ssh ... 'cd ~/app && docker compose logs -f'
""")

    finally:
        # Cleanup temp files
        for f in [tmp_env, tmp_compose]:
            if os.path.exists(f):
                os.remove(f)


# ── Destroy ──────────────────────────────────────────────────

def destroy(cfg: dict):
    """Terminate instance and cleanup security group."""
    import boto3
    ec2 = boto3.client("ec2", region_name=cfg["AWS_REGION"])

    found = find_existing_instance(ec2, cfg)
    if not found:
        print("No running instance found.")
        return

    instance_id, ip = found
    confirm = input(f"⚠️  Terminate instance {instance_id} ({ip})? [y/N]: ")
    if confirm.lower() != "y":
        print("Cancelled.")
        return

    ec2.terminate_instances(InstanceIds=[instance_id])
    print(f"   Terminating {instance_id}...")
    waiter = ec2.get_waiter("instance_terminated")
    waiter.wait(InstanceIds=[instance_id])
    print("   ✅ Instance terminated.")

    # Optionally delete security group
    try:
        sgs = ec2.describe_security_groups(
            Filters=[{"Name": "group-name", "Values": [cfg["SECURITY_GROUP_NAME"]]}],
        )
        if sgs["SecurityGroups"]:
            sg_id = sgs["SecurityGroups"][0]["GroupId"]
            ec2.delete_security_group(GroupId=sg_id)
            print(f"   Deleted security group: {sg_id}")
    except Exception as e:
        print(f"   Could not delete security group: {e}")


# ── Main ──────────────────────────────────────────────────────

def main():
    _apply_aws_env_from_dotenv()

    parser = argparse.ArgumentParser(description="Deploy Education AI Assistant to AWS EC2")
    parser.add_argument("--deploy-only", action="store_true", help="Deploy to existing instance (set EC2_HOST in CONFIG)")
    parser.add_argument("--dry-run", action="store_true", help="Preview deployment without executing")
    parser.add_argument("--destroy", action="store_true", help="Terminate instance and cleanup")
    args = parser.parse_args()

    print("=" * 50)
    print("  Education AI Assistant — EC2 Deployment")
    print("=" * 50)

    cfg = CONFIG.copy()

    # --- Destroy mode ---
    if args.destroy:
        destroy(cfg)
        return

    # --- Deploy-only mode (skip EC2 creation) ---
    if args.deploy_only:
        if not cfg["EC2_HOST"]:
            print("❌ Set EC2_HOST in CONFIG for --deploy-only mode")
            sys.exit(1)
        if not cfg["SSH_KEY_PATH"]:
            print("❌ Set SSH_KEY_PATH in CONFIG for --deploy-only mode")
            sys.exit(1)
        print(f"\n🎯 Deploy-only target: {cfg['EC2_USER']}@{cfg['EC2_HOST']}")
        deploy_app(cfg, cfg["EC2_HOST"], dry_run=args.dry_run)
        return

    # --- Full deploy: create infrastructure + deploy ---
    try:
        import boto3
    except ImportError:
        print("❌ boto3 not installed. Run: pip install boto3")
        sys.exit(1)

    ec2 = boto3.client("ec2", region_name=cfg["AWS_REGION"])
    print(f"\n   Region: {cfg['AWS_REGION']}")

    # Check for existing instance
    existing = find_existing_instance(ec2, cfg)
    if existing:
        instance_id, public_ip = existing
        print(f"\n   Found existing instance: {instance_id} ({public_ip})")
        reuse = input("   Reuse this instance? [Y/n]: ").strip().lower()
        if reuse != "n":
            cfg["EC2_INSTANCE_ID"] = instance_id
            cfg["EC2_HOST"] = public_ip
            key_path = ensure_key_pair(ec2, cfg)
            cfg["SSH_KEY_PATH"] = key_path
            deploy_app(cfg, public_ip, dry_run=args.dry_run)
            return
        print("   Will create a new instance.")

    # Step 1: Key pair
    print("\n[1/4] Key Pair")
    key_path = ensure_key_pair(ec2, cfg)
    cfg["SSH_KEY_PATH"] = key_path

    # Step 2: Security group
    print("\n[2/4] Security Group")
    sg_id = ensure_security_group(ec2, cfg)

    # Step 3: AMI
    print("\n[3/4] Finding Ubuntu 24.04 AMI")
    ami_id = find_ubuntu_ami(ec2)

    if args.dry_run:
        print(f"\n📋 [DRY RUN] Would launch:")
        print(f"   AMI:   {ami_id}")
        print(f"   Type:  {cfg['INSTANCE_TYPE']}")
        print(f"   SG:    {sg_id}")
        print(f"   Key:   {cfg['KEY_PAIR_NAME']}")
        print(f"   Disk:  {cfg['VOLUME_SIZE_GB']}GB gp3")
        deploy_app(cfg, "0.0.0.0", dry_run=True)
        return

    # Step 4: Launch
    print("\n[4/4] Launching EC2 Instance")
    instance_id, public_ip = launch_instance(ec2, cfg, ami_id, sg_id)
    cfg["EC2_HOST"] = public_ip
    cfg["EC2_INSTANCE_ID"] = instance_id

    # Deploy the app
    deploy_app(cfg, public_ip)


if __name__ == "__main__":
    main()
