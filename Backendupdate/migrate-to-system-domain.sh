#!/usr/bin/env bash
# Point VPS backend disk + nginx at /var/www/system.courseenglish.com
# Old app.pioneersedu.com hostname still 301s to system.courseenglish.com.
set -euo pipefail

SSH_HOST="${SSH_HOST:-root@147.93.57.214}"
OLD_DIR="${OLD_DIR:-/var/www/app.pioneersedu.com}"
NEW_DIR="${NEW_DIR:-/var/www/system.courseenglish.com}"

ssh_cmd() {
  if [[ -n "${SSHPASS:-}" ]] && command -v sshpass >/dev/null 2>&1; then
    sshpass -e ssh -o StrictHostKeyChecking=accept-new "$@"
  else
    ssh -o StrictHostKeyChecking=accept-new "$@"
  fi
}

echo "==> Renaming backend path to ${NEW_DIR} on ${SSH_HOST}"

ssh_cmd "${SSH_HOST}" bash -s <<REMOTE
set -euo pipefail
OLD_DIR="${OLD_DIR}"
NEW_DIR="${NEW_DIR}"

if [[ -d "\$OLD_DIR" && ! -e "\$NEW_DIR" ]]; then
  mv "\$OLD_DIR" "\$NEW_DIR"
  echo "Moved \$OLD_DIR -> \$NEW_DIR"
elif [[ -d "\$NEW_DIR" ]]; then
  echo "Already at \$NEW_DIR"
else
  echo "ERROR: neither \$OLD_DIR nor \$NEW_DIR exists" >&2
  exit 1
fi

SRC=""
for f in /etc/nginx/sites-enabled/app.pioneersedu.com /etc/nginx/sites-available/app.pioneersedu.com /etc/nginx/sites-enabled/system.courseenglish.com; do
  if [[ -f "\$f" || -L "\$f" ]]; then
    SRC="\$f"
    break
  fi
done

if [[ -z "\$SRC" ]]; then
  echo "ERROR: no nginx site file found" >&2
  exit 1
fi

DEST=/etc/nginx/sites-available/system.courseenglish.com
cp -a "\$SRC" "\$DEST.bak.\$(date +%Y%m%d%H%M%S)" 2>/dev/null || true
# Copy real file if SRC is a symlink
if [[ -L "\$SRC" ]]; then
  cp -a "\$(readlink -f "\$SRC")" "\$DEST"
else
  cp -a "\$SRC" "\$DEST"
fi

sed -i "s|/var/www/app.pioneersedu.com|\$NEW_DIR|g" "\$DEST"
sed -i "s|proxy_set_header Host app.pioneersedu.com;|proxy_set_header Host system.courseenglish.com;|g" "\$DEST"

ln -sfn "\$DEST" /etc/nginx/sites-enabled/system.courseenglish.com
if [[ -L /etc/nginx/sites-enabled/app.pioneersedu.com || -f /etc/nginx/sites-enabled/app.pioneersedu.com ]]; then
  rm -f /etc/nginx/sites-enabled/app.pioneersedu.com
fi

for f in /etc/nginx/sites-available/courseenglish.com /etc/nginx/sites-enabled/courseenglish.com; do
  if [[ -f "\$f" ]]; then
    sed -i "s|proxy_set_header Host app.pioneersedu.com;|proxy_set_header Host system.courseenglish.com;|g" "\$f"
    sed -i "s|/var/www/app.pioneersedu.com|\$NEW_DIR|g" "\$f"
  fi
done

if [[ -f /etc/nginx/sites-available/app.pioneersedu.com ]]; then
  sed -i "s|/var/www/app.pioneersedu.com|\$NEW_DIR|g" /etc/nginx/sites-available/app.pioneersedu.com
fi

cd "\$NEW_DIR"
if [[ -f .env ]]; then
  sed -i "s|^APP_URL=.*|APP_URL=https://system.courseenglish.com|" .env
fi
php artisan config:cache
php artisan route:cache
php artisan view:cache

nginx -t
systemctl reload nginx
systemctl reload php8.4-fpm 2>/dev/null || systemctl reload php8.3-fpm 2>/dev/null || true

echo "Backend path: \$NEW_DIR"
ls -ld "\$NEW_DIR"
REMOTE

echo "==> Done. Verify: https://system.courseenglish.com/up"
