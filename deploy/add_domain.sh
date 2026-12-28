#!/usr/bin/env bash
# ======================================================================
# Mining Digital Twin: serve the site on an additional domain.
#
# Run on the AWS server as ubuntu, once the new domain's DNS A record
# points to this server:
#
#   bash deploy/add_domain.sh twin.example.me
#
# The old domain keeps working, so printed links and QR codes stay valid.
# Safe to run again if a step fails. Nginx is put back if its config test
# or the certificate request fails.
# ======================================================================
set -euo pipefail

APP_DIR="${APP_DIR:-/home/ubuntu/mining-digital-twin}"
SITE="${SITE:-/etc/nginx/sites-available/minetwin}"
OLD_DOMAIN="${OLD_DOMAIN:-minetwinenvironment.duckdns.org}"
SERVER_IP="${SERVER_IP:-52.65.13.198}"
ENV_FILE="$APP_DIR/frontend/.env.production"
NEW_DOMAIN="${1:-}"

log() { echo "[domain] $*"; }
fail() { log "ERROR: $*"; exit 1; }

[[ "$NEW_DOMAIN" =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$ ]] \
  || fail "give the new domain in lower case, without https://"
[ "$NEW_DOMAIN" != "$OLD_DOMAIN" ] || fail "that is the current domain"
grep -q 'serviceUrl(' "$APP_DIR/frontend/src/App.jsx" \
  || fail "this server does not have the domain-independent frontend yet; deploy main first"

# 1. DNS: Let's Encrypt can only check a name that already points here
resolved="$(getent ahostsv4 "$NEW_DOMAIN" | awk '{print $1}' | sort -u || true)"
[ "$resolved" = "$SERVER_IP" ] \
  || fail "$NEW_DOMAIN resolves to '${resolved:-nothing}', expected $SERVER_IP. Fix the A record or wait for DNS."

# 2. Nginx: answer to the new name next to the old one
backup="$HOME/minetwin-nginx-before-domain-$(date +%F-%H%M%S)"
sudo cat "$SITE" > "$backup"
log "Nginx config saved to $backup"

restore_nginx() {
  log "putting the Nginx config back"
  sudo cp "$backup" "$SITE"
  sudo nginx -t && sudo systemctl reload nginx
}

old_re="${OLD_DOMAIN//./\\.}"
new_re="${NEW_DOMAIN//./\\.}"
grep -Eq "^[[:space:]]*server_name[^;]*[[:space:]]$old_re[[:space:];]" "$backup" \
  || fail "no server_name line with $OLD_DOMAIN in $SITE"
sudo sed -E -i \
  "/^[[:space:]]*server_name[^;]*[[:space:]]$new_re[[:space:];]/! s/^([[:space:]]*server_name[^;]*[[:space:]]$old_re)([[:space:];])/\1 $NEW_DOMAIN\2/" \
  "$SITE"
sudo nginx -t || { restore_nginx; fail "Nginx rejected the new config"; }
sudo systemctl reload nginx

# 3. HTTPS: one certificate for both names, renewed by the certbot timer
sudo certbot --nginx --non-interactive --redirect --expand \
  --cert-name "$OLD_DOMAIN" -d "$OLD_DOMAIN" -d "$NEW_DOMAIN" \
  || { restore_nginx; fail "no certificate for $NEW_DOMAIN"; }

# 4. Frontend: drop the fixed addresses, so it uses the domain it is opened at
if grep -Eq '^VITE_(API|TITILER|PG_TILESERV)_BASE_URL=' "$ENV_FILE"; then
  cp "$ENV_FILE" "$ENV_FILE.before-domain"
  sed -E -i '/^VITE_(API|TITILER|PG_TILESERV)_BASE_URL=/d' "$ENV_FILE"
fi
bash "$APP_DIR/deploy/deploy.sh" --force

# 5. Check both addresses from the outside in
for domain in "$NEW_DOMAIN" "$OLD_DOMAIN"; do
  curl -fsS --max-time 15 -o /dev/null "https://$domain/" || fail "https://$domain/ does not load"
  curl -fsS --max-time 15 -o /dev/null "https://$domain/api/health" || fail "https://$domain/api/health does not answer"
  log "OK: https://$domain"
done
