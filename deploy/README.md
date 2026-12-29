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

## Tests

GitHub runs these on every push. To run them on the laptop, from the project
folder:

```powershell
npm --prefix frontend test
.venv\Scripts\python.exe -m pytest backend/tests
```

Backend tests that need the database or `Data/COG` are skipped where those are
missing. The server's Python packages are pinned in `backend/requirements.txt`.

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

## Shared watchlist password

Anyone can read the shared watchlist; changing it needs a password. Until one
is set, each visitor's watchlist stays in their own browser. To set it, or to
change it later, run this on the laptop and type the password when asked:

```powershell
ssh -t -i "D:\AGSRT Project\mining-digital-twin\mining-digital-twin-key.pem" ubuntu@52.65.13.198 "cd mining-digital-twin/backend && .venv/bin/python set_admin_password.py"
```

It creates the table `analytics.watchlist` if it is missing and writes the
password's hash, never the password, to the server's `.env`. No restart is
needed. Changing the password signs everyone out. To turn the shared list off
again, remove the `WATCHLIST_ADMIN_PASSWORD_HASH` line from `.env`.

## Chat assistant (Ask AI)

The assistant uses the free tier of Google Gemini. Its button shows on the website
only when the server has a key:

1. Make a key at https://aistudio.google.com/apikey. Leave billing off for its
   project: then it cannot cost anything, and Google refuses questions above the
   free limit instead.
2. On the laptop, run this and paste the key when asked:

```powershell
ssh -t -i "D:\AGSRT Project\mining-digital-twin\mining-digital-twin-key.pem" ubuntu@52.65.13.198 "cd mining-digital-twin/backend && .venv/bin/python set_chat_key.py"
```

The key is tested and written to the server's `.env`. No restart is needed. To
turn the assistant off, remove the `GEMINI_API_KEY` line from `.env`.

To teach it something, edit `backend/chat_knowledge.md` and push. It also reads the
texts in `frontend/src/helpText.js` and the lease register, without the names of
lease holders. It does not store questions. On the free tier Google may use them to
improve its products, people there may read them, and its terms allow only the paid
tier for visitors from the EEA, Switzerland and the UK.

## Backups and restore

`minetwin-backup.timer` runs `deploy/backup_db.sh` every night at 02:30 UTC
(08:00 IST). On the server it writes, and keeps the newest 7 of each:

- `~/minetwin_backups/db/minetwin-YYYY-MM-DD.dump` and its `.sha256`
- `~/minetwin_backups/config/config-YYYY-MM-DD.tgz`: nginx site, systemd units,
  `.env` and `.env.production`. It contains the database password; keep it private.

These files are on the same disk as the database, so they are also copied to the
laptop; see "Off-site copies" below. The rasters in `Data/` are not backed up
here: they exist on the server and on the laptop.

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

### Off-site copies

The Windows scheduled task "MineTwin Offsite Backup" runs
`deploy/pull_backups.ps1` on the laptop every day at 09:00, or as soon as
possible afterwards. It runs only while you are logged on to Windows.

| Copy | Where | What | Kept |
| --- | --- | --- | --- |
| Laptop | `D:\AGSRT Project\minetwin_offsite_backups` | database dump (checksum verified), config archive | 14 |
| Google Drive | `My Drive\MineTwin_Backups` | database dump only, encrypted (7-Zip AES-256) | 4 |

The result of each run is in `pull.log` in the laptop folder. The config archive
contains the database password, so it stays on the laptop.

One-time setup on a laptop, in PowerShell from the project folder:

```powershell
# SSH key: a private copy, because Windows ssh refuses a key others can read
mkdir "$env:USERPROFILE\.minetwin" -Force
copy mining-digital-twin-key.pem "$env:USERPROFILE\.minetwin\server-key.pem"

# Google Drive copy: install 7-Zip and Google Drive for Desktop, sign in, then
powershell -ExecutionPolicy Bypass -File deploy\pull_backups.ps1 -SetPassword

# Daily schedule, then a run right now
powershell -ExecutionPolicy Bypass -File deploy\pull_backups.ps1 -RegisterTask
powershell -ExecutionPolicy Bypass -File deploy\pull_backups.ps1
```

**Save the backup password in a password manager as well.** The saved copy works
only for this Windows user on this laptop. If both are lost, the Google Drive
backups cannot be opened.

If `pull.log` says it cannot reach the server, the laptop's IP address has
probably changed. Look it up at checkip.amazonaws.com and allow it as `/32` for
SSH (port 22) in the AWS security group.

To restore from an off-site copy:

1. From Google Drive, right-click the `.7z` file, choose 7-Zip > Extract Here and
   enter the password. A laptop copy needs no password.
2. Copy the dump to the server:
   `scp -i "$env:USERPROFILE\.minetwin\server-key.pem" minetwin-YYYY-MM-DD.dump ubuntu@52.65.13.198:`
3. Follow "Emergency: restore the live database" above from step 2, using the path
   of that file as `DUMP`. On a new server, install PostgreSQL 18 with PostGIS first.
