#!/usr/bin/env bash
# First-time or subsequent worker deployment on the Elwan Debian VPS.
set -euo pipefail
if [ "$(id -u)" -ne 0 ]; then echo "Run as root"; exit 1; fi
cd /srv/apps/elwan/whatsapp-worker
node -e 'const [a,b]=process.versions.node.split(".").map(Number);if(a<22||(a===22&&b<13)){console.error("Node >=22.13 required");process.exit(1)}'
systemctl cat elwan-api >/dev/null
apt-get update
apt-get install -y chromium openssl
if ! id elwan-wa >/dev/null 2>&1; then
  useradd --system --user-group --home-dir /var/lib/elwan-whatsapp --shell /usr/sbin/nologin elwan-wa
fi
# Reuse the same secret on later deploys; never print it.
if [ ! -e /etc/elwan-whatsapp.env ]; then
  (umask 077; printf 'WHATSAPP_WORKER_TOKEN=%s\n' "$(openssl rand -hex 32)" > /etc/elwan-whatsapp.env)
fi
chown root:root /etc/elwan-whatsapp.env
chmod 600 /etc/elwan-whatsapp.env
grep -Eq '^WHATSAPP_WORKER_TOKEN=[a-fA-F0-9]{64}$' /etc/elwan-whatsapp.env
PUPPETEER_SKIP_DOWNLOAD=true npm install --omit=dev
npm run check
install -m 0644 elwan-whatsapp.service /etc/systemd/system/elwan-whatsapp.service
install -d -m 0755 /etc/systemd/system/elwan-api.service.d
printf '[Service]\nEnvironmentFile=/etc/elwan-whatsapp.env\n' > /etc/systemd/system/elwan-api.service.d/whatsapp.conf
systemctl daemon-reload
systemctl enable elwan-whatsapp
systemctl restart elwan-whatsapp
systemctl status elwan-whatsapp --no-pager
echo "Worker installed. Build and restart elwan-api, rebuild web, then link the account in the app."
