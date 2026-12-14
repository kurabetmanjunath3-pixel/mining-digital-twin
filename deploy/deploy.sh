#!/usr/bin/env bash
# ======================================================================
# Mining Digital Twin: pull-based auto-deploy for the AWS server.
#
# Runs every 2 minutes from the minetwin-deploy.timer systemd timer.
# If GitHub `main` has new commits it fast-forwards the server copy,
# rebuilds the frontend and/or restarts the backend for what changed,
# checks the API, and rolls back to the previous commit if the check
# fails.
#
# Manual run:   bash deploy/deploy.sh            (deploy if behind)
#               bash deploy/deploy.sh --force    (rebuild + restart now)
# Logs:         journalctl -u minetwin-deploy -n 100
# ======================================================================
set -euo pipefail

APP_DIR="${APP_DIR:-/home/ubuntu/mining-digital-twin}"
BRANCH="${BRANCH:-main}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:8001/api/health}"
TITILER_HEALTH_URL="${TITILER_HEALTH_URL:-http://127.0.0.1:8000/healthz}"
# What --force and a rollback rebuild/restart
ALL_PARTS=$'backend/\nfrontend/\ndeploy/titiler_guard.py'
FORCE=0
[ "${1:-}" = "--force" ] && FORCE=1

log() { echo "[deploy $(date -u +%H:%M:%SZ)] $*"; }

# Only one deploy at a time
exec 9>/tmp/minetwin-deploy.lock
flock -n 9 || { log "another deploy is running"; exit 0; }

# Node is installed with NVM on the server
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

cd "$APP_DIR"

git fetch --quiet origin "$BRANCH"
OLD="$(git rev-parse HEAD)"
NEW="$(git rev-parse "origin/$BRANCH")"

if [ "$OLD" = "$NEW" ] && [ "$FORCE" -eq 0 ]; then
  exit 0
fi

# A commit that already failed is not retried every 2 minutes (each retry
# would restart the live backend). Push a fix, or use --force to retry.
FAILED_FILE="$HOME/.minetwin-deploy-failed"
if [ "$FORCE" -eq 0 ] && [ "$(cat "$FAILED_FILE" 2>/dev/null)" = "$NEW" ]; then
  exit 0
fi

# Never overwrite edits made directly on the server
if ! git diff --quiet || ! git diff --cached --quiet; then
  log "ERROR: the server has uncommitted edits to tracked files; not deploying."
  log "Commit them to GitHub (or 'git stash') first:"
  git status --short
  exit 1
fi

if [ "$FORCE" -eq 1 ]; then
  CHANGED="$ALL_PARTS"
else
  CHANGED="$(git diff --name-only "$OLD" "$NEW")"
fi

# Each step returns explicitly on failure: `set -e` has no effect inside a
# function called from an `if`, so a failed build would otherwise look OK.
build_and_restart() {
  local changed="$1"

  if echo "$changed" | grep -q '^backend/requirements.txt$' \
     && [ -f backend/requirements.txt ]; then
    log "installing backend requirements"
    backend/.venv/bin/pip install --quiet -r backend/requirements.txt || return 1
  fi

  if echo "$changed" | grep -q '^frontend/'; then
    log "building frontend"
    ( cd frontend && npm ci --no-audit --no-fund && npm run build ) || return 1
  fi

  if echo "$changed" | grep -q '^backend/'; then
    log "restarting backend"
    sudo systemctl restart minetwin-backend || return 1
  fi

  if echo "$changed" | grep -q '^deploy/titiler_guard.py$'; then
    log "restarting titiler"
    sudo systemctl restart minetwin-titiler || return 1
    health_ok "$TITILER_HEALTH_URL" || return 1
  fi
  return 0
}

health_ok() {
  local url="${1:-$HEALTH_URL}"
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    if curl -fsS --max-time 5 "$url" >/dev/null 2>&1; then
      return 0
    fi
    sleep 3
  done
  return 1
}

log "deploying ${OLD:0:7} -> ${NEW:0:7}"
git merge --ff-only --quiet "origin/$BRANCH"

if build_and_restart "$CHANGED" && health_ok; then
  rm -f "$FAILED_FILE"
  log "deploy OK at $(git rev-parse --short HEAD)"
  exit 0
fi

log "ERROR: deploy failed; rolling back to ${OLD:0:7}"
echo "$NEW" > "$FAILED_FILE"
git reset --hard --quiet "$OLD"
build_and_restart "$ALL_PARTS" || true
health_ok && log "rollback OK" || log "ERROR: rollback health check failed too"
exit 1
