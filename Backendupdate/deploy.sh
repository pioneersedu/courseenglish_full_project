#!/usr/bin/env bash
# Deploy Backendupdate → https://system.courseenglish.com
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
REMOTE_DIR="${REMOTE_DIR:-/var/www/system.courseenglish.com}"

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

echo "==> Syncing backend to ${SSH_HOST}:${REMOTE_DIR}"
rsync -az --delete \
  --exclude '.git/' \
  --exclude 'node_modules/' \
  --exclude 'vendor/' \
  --exclude '.env' \
  --exclude 'public/storage' \
  --exclude 'storage/app/public/' \
  --exclude 'storage/logs/*' \
  --exclude 'storage/framework/cache/data/*' \
  --exclude 'storage/framework/sessions/*' \
  --exclude 'storage/framework/views/*' \
  --exclude 'bootstrap/cache/*.php' \
  --exclude 'database/database.sqlite' \
  --exclude '.DS_Store' \
  -e "$(rsync_ssh)" \
  "${SCRIPT_DIR}/" \
  "${SSH_HOST}:${REMOTE_DIR}/"

echo "==> Installing dependencies and optimizing on server"
ssh_cmd "${SSH_HOST}" bash -s <<REMOTE
set -euo pipefail
cd "${REMOTE_DIR}"

composer install --no-dev --optimize-autoloader --no-interaction
php artisan migrate --force
php artisan db:seed --class=EmailTemplateSeeder --force

# Keep storage symlink pointing at this app's storage (never old app.pioneersedu.com / Mac paths)
if [ -L public/storage ]; then
  target=\$(readlink public/storage || true)
  if echo "\$target" | grep -Eq '/Users/|app\.pioneersedu\.com' || [ ! -e public/storage ]; then
    rm -f public/storage
  fi
fi
expected_storage="${REMOTE_DIR}/storage/app/public"
if [ ! -L public/storage ] || [ "\$(readlink -f public/storage 2>/dev/null || true)" != "\$(readlink -f "\$expected_storage" 2>/dev/null || true)" ]; then
  rm -f public/storage
  ln -s "\$expected_storage" public/storage
  chown -h www-data:www-data public/storage 2>/dev/null || true
fi

php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan cache:clear-api 2>/dev/null || php artisan cache:clear

mkdir -p storage/fonts storage/app/mpdf
chown -R www-data:www-data storage bootstrap/cache 2>/dev/null || true
chmod -R 775 storage bootstrap/cache 2>/dev/null || true
systemctl reload php8.4-fpm 2>/dev/null || systemctl reload php8.3-fpm 2>/dev/null || true

echo "Backend deploy complete: ${REMOTE_DIR}"
REMOTE

echo "==> Done. Verify: https://system.courseenglish.com/up"
