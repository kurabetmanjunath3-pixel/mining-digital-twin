#!/usr/bin/env bash
# ======================================================================
# Mining Digital Twin: nightly database + server config backup.
#
# Runs on the AWS server as ubuntu from minetwin-backup.timer.
#   db/minetwin-YYYY-MM-DD.dump (+ .sha256)   pg_dump custom format
#   config/config-YYYY-MM-DD.tgz              nginx, systemd, .env files
# The newest 7 of each are kept. The config archive contains secrets:
# every file is readable by ubuntu only.
#
# Logs: journalctl -u minetwin-backup -n 50
# ======================================================================
set -euo pipefail
umask 077

APP_DIR="${APP_DIR:-/home/ubuntu/mining-digital-twin}"
BACKUP_DIR="${BACKUP_DIR:-/home/ubuntu/minetwin_backups}"
DB_NAME="minetwin"
PG_CLUSTER="18/main"
KEEP=7
MIN_FREE_KB=$((2 * 1024 * 1024))   # 2 GB

log() { echo "[backup $(date -u +%H:%M:%SZ)] $*"; }

mkdir -p "$BACKUP_DIR/db" "$BACKUP_DIR/config"

# Shared with restore_test.sh, so the two never overlap
exec 9>"$BACKUP_DIR/.lock"
flock -n 9 || { log "ERROR: another backup or restore test is running"; exit 1; }

free_kb="$(df --output=avail -k "$BACKUP_DIR" | tail -1 | tr -d ' ')"
if [ "$free_kb" -lt "$MIN_FREE_KB" ]; then
  log "ERROR: less than 2 GB free; no backup written"
  exit 1
fi

day="$(date +%F)"
dump="$BACKUP_DIR/db/$DB_NAME-$day.dump"
config="$BACKUP_DIR/config/config-$day.tgz"

# Written under a temporary name, so a failed run never leaves a broken
# file that looks like a good backup.
trap 'rm -f "$dump.partial" "$config.partial"' EXIT

log "dumping $DB_NAME"
sudo -u postgres env PGCLUSTER="$PG_CLUSTER" pg_dump -Fc -d "$DB_NAME" > "$dump.partial"
pg_restore --list "$dump.partial" > /dev/null
mv "$dump.partial" "$dump"
( cd "$BACKUP_DIR/db" && sha256sum "$(basename "$dump")" > "$(basename "$dump").sha256" )
log "database: $dump ($(du -h "$dump" | cut -f1))"

log "archiving server config"
app_rel="${APP_DIR#/}"
cd /
tar -czf "$config.partial" \
  etc/nginx/sites-available/minetwin \
  etc/systemd/system/minetwin-*.service \
  etc/systemd/system/minetwin-*.timer \
  "$app_rel/frontend/.env.production" \
  "$app_rel/.env"
mv "$config.partial" "$config"
log "config: $config"

# Only reached when today's backup succeeded. Names sort by date.
prune() {
  local dir="$1" pattern="$2" old
  find "$dir" -maxdepth 1 -type f -name "$pattern" | sort -r | tail -n "+$((KEEP + 1))" |
    while IFS= read -r old; do
      log "removing old backup $(basename "$old")"
      rm -f -- "$old" "$old.sha256"
    done
}
prune "$BACKUP_DIR/db" "$DB_NAME-????-??-??.dump"
prune "$BACKUP_DIR/config" "config-????-??-??.tgz"

log "backup OK"
