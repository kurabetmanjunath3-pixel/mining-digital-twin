# Local → GitHub → AWS pipeline

```
Windows folder  --(push_to_github.cmd)-->  GitHub main  --(timer, every 2 min)-->  AWS EC2
                                               |
                                               +--> GitHub Actions CI (lint + build check)
```

## Everyday use

1. Change code in `D:\AGSRT Project\mining-digital-twin`.
2. Double-click `push_to_github.cmd` (or `git add -A`, `git commit`, `git push`).
3. Within about 2 minutes the server pulls the commit, rebuilds the frontend
   and/or restarts the backend, and checks `/api/health`. If the check fails it
   rolls back to the previous commit.

What is **not** deployed this way: `Data/` (rasters), `.env` files, the
database. Those stay as they are on the server.

Never edit tracked code directly on the server: the deploy stops and logs an
error until those edits are committed or stashed.

## Checking a deploy (on the server)

```bash
journalctl -u minetwin-deploy -n 50 --no-pager   # last deploy logs
systemctl list-timers minetwin-deploy.timer      # next run
bash ~/mining-digital-twin/deploy/deploy.sh --force   # rebuild now
```

## One-time server setup

Run on the EC2 server as `ubuntu`:

```bash
cd ~/mining-digital-twin

# 1. Back up the current server code (AWS-only edits included)
tar --exclude=Data --exclude=node_modules --exclude=.venv --exclude=titiler-venv \
    -czf ~/minetwin-code-before-autodeploy-$(date +%F).tgz .
git diff > ~/minetwin-server-edits-$(date +%F).patch

# 2. The raster paths now come from VITE_RASTER_ROOT, so the server-only
#    MapView.jsx edit is no longer needed. Make sure the production env has it:
grep VITE_RASTER_ROOT frontend/.env.production frontend/.env 2>/dev/null \
  || cp frontend/.env.production.example frontend/.env.production

# 3. Put the server copy on GitHub main (edits are saved in the patch above)
git stash push -m "server edits before auto-deploy"
git fetch origin && git checkout main && git merge --ff-only origin/main

# 4. Install the timer and do the first deploy
sudo cp deploy/minetwin-deploy.service deploy/minetwin-deploy.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now minetwin-deploy.timer
bash deploy/deploy.sh --force
```

The server needs read access to the private GitHub repo (an SSH deploy key or
the existing SSH remote). Check with `git fetch origin`.

## TiTiler allow-list

TiTiler opens whatever its public `?url=` parameter names, so production runs
it through `deploy/titiler_guard.py`. Only files under `TITILER_ALLOWED_ROOT`
(`Data/`) can be opened. Other paths, remote URLs and GDAL `/vsi...` paths get
403, and methods other than GET/HEAD/OPTIONS get 405.

Changing `titiler_guard.py` deploys like other code (TiTiler is restarted and
checked). The systemd unit is not deployed automatically; after changing
`deploy/minetwin-titiler.service`, run on the server:

```bash
sudo cp ~/mining-digital-twin/deploy/minetwin-titiler.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl restart minetwin-titiler
```

Check: `curl -s -o /dev/null -w '%{http_code}\n' 'http://127.0.0.1:8000/cog/info?url=/etc/passwd'`
must print 403.

## Backups and restore

`minetwin-backup.timer` runs `deploy/backup_db.sh` every night at 02:30 UTC
(08:00 IST). On the server it writes, and keeps the newest 7 of each:

- `~/minetwin_backups/db/minetwin-YYYY-MM-DD.dump` and its `.sha256`
- `~/minetwin_backups/config/config-YYYY-MM-DD.tgz`: nginx site, systemd units,
  `.env` and `.env.production`. It contains the database password; keep it private.

Not covered: the rasters in `Data/`, and loss of the server itself, because
these files are on the same disk as the database. That needs an off-site copy.

```bash
journalctl -u minetwin-backup -n 20 --no-pager     # last backup log
sudo systemctl start minetwin-backup.service       # back up now
bash ~/mining-digital-twin/deploy/restore_test.sh  # prove the newest dump restores
```

The restore test uses a scratch database and only reads the live one.

### Emergency: restore the live database

This replaces everything in `minetwin` with the chosen dump; later changes are
lost. It runs as one transaction, so if it fails the database is left as it was.

```bash
# 1. Pick a dump and check it
cd ~/minetwin_backups/db && ls -l
DUMP=minetwin-YYYY-MM-DD.dump
sha256sum --check "$DUMP.sha256"

# 2. Stop what uses the database, and pause auto-deploy
sudo systemctl stop minetwin-deploy.timer minetwin-backend minetwin-pgtileserv

# 3. Keep a copy of the current state, if it can still be read
sudo -u postgres pg_dump -Fc -d minetwin > ~/minetwin-before-restore.dump

# 4. Restore
sudo -u postgres pg_restore --clean --if-exists --single-transaction -d minetwin < "$DUMP"

# 5. Start everything again and check
sudo systemctl start minetwin-pgtileserv minetwin-backend minetwin-deploy.timer
curl -fsS http://127.0.0.1:8001/api/db-health
```

If the `minetwin` database no longer exists, run
`sudo -u postgres createdb -T template0 minetwin` before step 4.

To get a config file back, extract the archive to an empty folder and copy what
you need: `mkdir ~/cfg && tar -xzf config-YYYY-MM-DD.tgz -C ~/cfg`.
