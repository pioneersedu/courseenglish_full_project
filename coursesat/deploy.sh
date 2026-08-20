#!/usr/bin/env bash
# Deploy coursesat → https://courseenglish.com (Next.js via PM2)
#
# Usage:
#   ./deploy.sh
#   SSH_HOST=root@your-server ./deploy.sh
#
# Password auth (optional — prefer SSH keys):
#   export SSHPASS='your-password'   # requires: brew install sshpass / apt install sshpass
#   ./deploy.sh
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SSH_HOST="${SSH_HOST:-root@147.93.57.214}"
REMOTE_DIR="${REMOTE_DIR:-/var/www/courseenglish.com}"
PM2_APP="${PM2_APP:-courseenglish}"

ssh_cmd() {
  if [[ -n "${SSHPASS:-}" ]]; then
    sshpass -e ssh -o StrictHostKeyChecking=accept-new "$@"
  else
    ssh -o StrictHostKeyChecking=accept-new "$@"
  fi
}

rsync_ssh() {
  if [[ -n "${SSHPASS:-}" ]]; then
    echo "sshpass -e ssh -o StrictHostKeyChecking=accept-new"
  else
    echo "ssh -o StrictHostKeyChecking=accept-new"
  fi
}

echo "==> Syncing frontend to ${SSH_HOST}:${REMOTE_DIR}"
rsync -az --delete \
  --exclude '.git/' \
  --exclude 'node_modules/' \
  --exclude '.next/' \
  --exclude '.env' \
  --exclude '.env.local' \
  --exclude '.DS_Store' \
  -e "$(rsync_ssh)" \
  "${SCRIPT_DIR}/" \
  "${SSH_HOST}:${REMOTE_DIR}/"

echo "==> Building and restarting on server"
ssh_cmd "${SSH_HOST}" bash -s <<REMOTE
set -euo pipefail
cd "${REMOTE_DIR}"

# Ensure production env exists
cat > .env.production <<'EOF'
NEXT_PUBLIC_API_BASE_URL=/api
NEXT_PUBLIC_BACKEND_URL=https://system.courseenglish.com
BACKEND_ORIGIN=https://system.courseenglish.com
EOF
cp .env.production .env.local

npm install
export BACKEND_ORIGIN=https://system.courseenglish.com
export NEXT_PUBLIC_API_BASE_URL=/api
export NEXT_PUBLIC_BACKEND_URL=https://system.courseenglish.com
npm run build

if pm2 describe "${PM2_APP}" >/dev/null 2>&1; then
  pm2 restart "${PM2_APP}"
else
  pm2 start npm --name "${PM2_APP}" -- start
  pm2 save
fi

echo "Frontend deploy complete: ${REMOTE_DIR}"
REMOTE

echo "==> Done. Verify: https://courseenglish.com/language-institutes"
