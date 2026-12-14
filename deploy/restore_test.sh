#!/usr/bin/env bash
# ======================================================================
# Mining Digital Twin: prove that the newest database dump restores.
#
# Restores it into a scratch database, compares the row count of every
# table with the live database, then drops the scratch database. The live
# database is only read.
#
# Run on the AWS server:  bash deploy/restore_test.sh
# A difference can also mean the live data changed since the dump.
# ======================================================================
set -euo pipefail
umask 077

BACKUP_DIR="${BACKUP_DIR:-/home/ubuntu/minetwin_backups}"
LIVE_DB="minetwin"
readonly TEST_DB="minetwin_restore_test"
PG_CLUSTER="18/main"

log() { echo "[restore-test $(date -u +%H:%M:%SZ)] $*"; }
pg() { sudo -u postgres env PGCLUSTER="$PG_CLUSTER" "$@"; }

exec 9>"$BACKUP_DIR/.lock"
flock -n 9 || { log "ERROR: another backup or restore test is running"; exit 1; }

dump="$(find "$BACKUP_DIR/db" -maxdepth 1 -type f -name "$LIVE_DB-????-??-??.dump" | sort | tail -1)"
[ -n "$dump" ] || { log "ERROR: no dump found in $BACKUP_DIR/db"; exit 1; }

log "checking $(basename "$dump")"
( cd "$BACKUP_DIR/db" && sha256sum --check --quiet "$(basename "$dump").sha256" )

work="$(mktemp -d)"
cleanup() {
  rm -rf "$work"
  pg dropdb --if-exists "$TEST_DB" 2>/dev/null || log "WARNING: could not drop $TEST_DB"
}
trap cleanup EXIT

pg dropdb --if-exists "$TEST_DB" 2>/dev/null
pg createdb -T template0 "$TEST_DB"
log "restoring into $TEST_DB"
pg pg_restore --exit-on-error -d "$TEST_DB" < "$dump"

# "schema.table|rows" for every table outside the system schemas
count_rows() {
  pg psql -X -At -v ON_ERROR_STOP=1 -d "$1" <<'SQL'
SELECT format('%I.%I', n.nspname, c.relname) || '|' ||
       (xpath('/row/n/text()',
              query_to_xml(format('SELECT count(*) AS n FROM %I.%I',
                                  n.nspname, c.relname),
                           false, true, '')))[1]::text
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE c.relkind = 'r'
  AND n.nspname !~ '^pg_'
  AND n.nspname <> 'information_schema'
ORDER BY 1;
SQL
}
count_rows "$LIVE_DB" > "$work/live"
count_rows "$TEST_DB" > "$work/restored"

tables="$(wc -l < "$work/live")"
rows="$(awk -F'|' '{ s += $2 } END { print s + 0 }' "$work/live")"

if [ "$tables" -gt 0 ] && diff "$work/live" "$work/restored" > "$work/diff"; then
  log "PASS: $tables tables, $rows rows, all counts match"
else
  log "FAIL: differences ('<' live, '>' restored):"
  cat "$work/diff" 2>/dev/null || true
  exit 1
fi
