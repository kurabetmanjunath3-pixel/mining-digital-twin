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
