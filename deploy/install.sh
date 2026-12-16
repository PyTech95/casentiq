#!/bin/bash
# Run as root in /var/www/casentiq after `git pull`. Safe to run again: builds the site, (re)starts the API, checks nginx.
set -euo pipefail
cd "$(dirname "$0")/.."
SITE=/etc/nginx/sites-available/store-casentiq
echo "1/5 build";   npm ci --no-audit --no-fund --silent; npm run build --silent | tail -1
echo "2/5 service user and data folder"
id casentiq >/dev/null 2>&1 || useradd --system --home-dir /var/lib/casentiq --shell /usr/sbin/nologin casentiq
install -d -o casentiq -g casentiq -m 700 /var/lib/casentiq
runuser -u casentiq -- node --version >/dev/null || { echo "The casentiq user cannot run node at $(command -v node)"; exit 1; }
echo "3/5 services"
install -m 644 deploy/casentiq.service deploy/casentiq-backup.service deploy/casentiq-backup.timer /etc/systemd/system/
systemctl daemon-reload; systemctl enable --quiet casentiq casentiq-backup.timer; systemctl restart casentiq; systemctl start casentiq-backup.timer
for i in 1 2 3 4 5 6 7 8 9 10; do curl -fs -o /dev/null http://127.0.0.1:4310/api/store && break; sleep 1; done
curl -fsS -o /dev/null http://127.0.0.1:4310/api/store || { journalctl -u casentiq -n 20 --no-pager; exit 1; }
echo "4/5 nginx"
install -m 644 deploy/nginx-app.conf /etc/nginx/snippets/casentiq-app.conf
if ! grep -q casentiq-app.conf "$SITE"; then
  cp "$SITE" "/root/store-casentiq.before-app"
  sed -i '0,/^\s*root \/var\/www\/casentiq\/dist;/s||&\n    include snippets/casentiq-app.conf;|' "$SITE"
fi
grep -q casentiq-app.conf "$SITE" || { echo "Could not add the include line to $SITE"; exit 1; }
nginx -t && systemctl reload nginx; sleep 2
echo "5/5 check"
for u in https://casentiq.com/ https://casentiq.com/admin https://casentiq.com/api/store https://casentiq.com/api/admin/me; do echo "$(curl -s -o /dev/null -w '%{http_code}' "$u") $u"; done
