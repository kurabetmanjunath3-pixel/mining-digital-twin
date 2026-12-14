# Mining–Environment Digital Twin — Master Project Handover

**Project:** Ballari–Vijayanagara Mine–Environment Digital Twin  
**Handover baseline:** 30 November 2026  
**Purpose:** Preserve the project context for continuation in a new ChatGPT account, VS Code/Codex session, or by another developer.  
**Status:** Research MVP deployed and user-tested; backup and recovery phase is next.

> This file is a project-context backup, not a backup of the actual source code, database, GIS datasets, credentials, or AWS account. Keep those separately. Deployment facts below reflect the recorded setup and user confirmations, not a fresh server audit. Commands marked planned must not be treated as completed work.

## 1. Executive overview

The project is a research-oriented web GIS digital twin for mining and environmental monitoring in the Ballari–Vijayanagara region of Karnataka, India. It integrates historical spatial datasets, current model-derived environmental conditions, mining lease information, spatial context, environmental risk indicators, and inspection workflows into an interactive map.

The goal is to demonstrate how spatial evidence can support environmental assessment, monitoring priorities and decision support around mining activity. The system is not a real-time physical sensor network. No physical IoT sensors or hardware are part of the agreed MVP. The architecture uses vector layers, analyzed raster layers, and external APIs. The long-term vision includes integrated 2D and 3D exploration, repeatable analysis and research validation.

### Core research questions (proposed framing)

- How have mining extent, land cover, vegetation, bare soil and temperature changed over the historical observation period?
- Which mining leases or surrounding locations show environmental risk indicators or adverse spatial change?
- How can proximity to drainage, roads, settlements and other environmental features inform inspection prioritization?
- Can a web-based GIS digital twin make heterogeneous geospatial evidence interpretable and reproducible for researchers?

These are suggested research questions, not formally approved thesis hypotheses. Risk scores and model-derived weather/air-quality values are decision-support indicators, not certified regulatory findings, causal evidence or measured site conditions. Validate methods and data before publication.

## 2. Where to resume

The user has completed the deployment documentation and wants to continue in VS Code with Codex rather than this ChatGPT account.

**Next task: Backup and Recovery.** No completed execution of the new backup routine was reported. Do not assume the backup directories or new dumps exist just because commands were supplied earlier.

After backup and recovery: reconcile AWS-only source edits with the Windows/GitHub repository, harden the public services, document operations, then resume research feature development only when requested.

## 3. Project identity and access

| Item | Recorded value |
|---|---|
| Live research application | https://minetwinenvironment.duckdns.org |
| AWS Elastic IPv4 | 52.65.13.198 |
| Previous public IP (obsolete) | 13.55.138.138 |
| EC2 instance name | mining-digital-twin |
| EC2 instance ID | i-003ec66eee03a829b |
| Region | Asia Pacific (Sydney), ap-southeast-2 |
| Instance | t3.small, x86_64 |
| Operating system | Ubuntu Server 24.04 LTS |
| Storage | 30 GiB gp3 |
| Private IPv4 observed | 172.31.1.81 |
| SSH user | ubuntu |
| Windows repository | D:\AGSRT Project\mining-digital-twin |
| AWS repository | /home/ubuntu/mining-digital-twin |
| Private GitHub repository | https://github.com/kurabetmanjunath3-pixel/mining-digital-twin |
| Git branch | main |
| SSH Git remote | git@github.com:kurabetmanjunath3-pixel/mining-digital-twin.git |

AWS was selected after payment verification difficulties on Google Cloud. Sydney was used because the account's AWS Free Plan restricted region selection. The account originally showed $100 credits and approximately 182 days remaining; these are historical observations, not a current billing guarantee. Monitor billing/credits, storage and public IPv4 charges. Do not create duplicate instances or release the Elastic IP accidentally.

The existing AWS SSH key file is named `mining-digital-twin-key.pem`; it was stored in the Windows Downloads folder. Do not place the key in this repository or share its contents. AWS access, GitHub credentials, DuckDNS account ownership and MFA/recovery access must be preserved separately before abandoning the old ChatGPT account.

## 4. Architecture

```text
Browser / React + Vite / MapLibre
             |
             | HTTPS 443 (HTTP 80 for redirect / ACME)
             v
           Nginx
             |-- /          -> frontend/dist
             |-- /api/      -> FastAPI 127.0.0.1:8001
             |-- /titiler/  -> TiTiler 127.0.0.1:8000
             |-- /tiles/    -> pg_tileserv port 7800
             |                    |
             |                    v
             |              PostgreSQL 18 + PostGIS (5432)
             |
             +-- FastAPI -> PostGIS, local raster sampling, Open-Meteo
             +-- TiTiler -> Data/COG
```

Nginx is the public entry point. Backend services and database ports must not be exposed directly to the internet. pg_tileserv was observed listening on all interfaces internally (0.0.0.0:7800), with access restricted by the AWS security group; future hardening should bind it to loopback.

### Software baseline

- React/Vite and MapLibre frontend; Vite 8.3.4 observed in deployment logs.
- Node.js 22.23.5 and npm 10.9.9 observed on AWS via NVM. Node 18 was incompatible with the installed frontend dependencies.
- FastAPI, Uvicorn, psycopg, httpx, numpy, rasterio and python-dotenv in a separate backend virtual environment.
- TiTiler application and Uvicorn in its own virtual environment.
- PostgreSQL 18 and PostGIS (3.7 observed during installation); PostgreSQL 16 installed but intentionally not running.
- Nginx 1.24.0 on Ubuntu; Certbot 2.9.0 observed at installation.
- Open-Meteo model-derived weather and air quality; satellite basemap attributed to Esri and other providers in the interface.
- Exact dependency versions and service binaries should be inventoried from the running host before rebuilding; installation used several unpinned packages.

## 5. Repository and data layout

```text
mining-digital-twin/
  backend/
    main.py                  # FastAPI endpoints, spatial and raster analysis
    .venv/                   # AWS backend environment; ignored
  frontend/
    src/
      App.jsx                # main UI, panels, assessment, watchlist workflows
      MapView.jsx            # map sources, layers, time switching, interaction
    .env                     # local development settings; ignored
    .env.production          # AWS build settings; keep untracked
    .env.example             # safe template
    package.json
    package-lock.json
    dist/                    # build output; ignored
    node_modules/            # ignored
  Data/
    COG/                     # raster datasets; ignored by Git
    Derived/                 # derived/hotspot outputs, where present
    vector/                  # source vector files, where present
  scripts/
  tools/
  .env                       # backend credentials; ignored, mode 600 on AWS
  .gitignore
  README.md
  STARTUP.md
  start_backend.cmd
  start_frontend.cmd
  AGENTS.md                  # suggested Codex guidance; verify whether created
  DEPLOYMENT.md              # previously generated Markdown handover
  BACKUP_RECOVERY.md         # planned, not confirmed created
  MINETWIN_MASTER_HANDOVER.md # this file
```

The exact repository tree should be checked. `Data/` and backups are intentionally outside Git history. A Git clone alone cannot recreate the application. The private repository may not include AWS changes made directly on the server.

### AWS paths

| Component | Path |
|---|---|
| Backend | /home/ubuntu/mining-digital-twin/backend |
| Backend Python | /home/ubuntu/mining-digital-twin/backend/.venv/bin/python |
| TiTiler Python | /home/ubuntu/mining-digital-twin/titiler-venv/bin/python |
| Frontend | /home/ubuntu/mining-digital-twin/frontend |
| COG root | /home/ubuntu/mining-digital-twin/Data/COG |
| pg_tileserv | /opt/pg_tileserv |
| Nginx site | /etc/nginx/sites-available/minetwin |
| Nginx enabled symlink | /etc/nginx/sites-enabled/minetwin |
| Database configuration | /etc/postgresql/18/main/ |
| Existing transferred dump | /var/lib/postgresql/minetwin_database.backup (verify present) |
| Proposed backup directory | /home/ubuntu/minetwin_backups |

## 6. Spatial datasets and database

The production database is `minetwin`. PostgreSQL 18 is active on port 5432. Recorded schemas include `admin`, `analytics`, `catalog`, `environment`, `geology`, `mining`, `transport`, and `public`.

### Verified baseline counts

| Table or metric | Value |
|---|---:|
| catalog.raster_catalog | 38 |
| mining.mining_lease | 63 |
| geology.geology_vb | 14 |
| Expired leases returned by summary endpoint | 65 |
| Present lease area returned by API (ha) | 10559.69 |
| Expired lease area returned by API (ha) | 10628.58 |
| Present iron ore leases | 58 |
| Present manganese ore leases | 5 |

Counts are deployment-test baselines, not immutable requirements if the research dataset is intentionally updated.

### pg_tileserv layer inventory observed

- `admin.ballari_district`, `admin.vijayanagara_district`, `admin.vb_study_area`, `admin.vb_taluk`
- `catalog.raster_catalog`
- `environment.drainage_network`, `environment.vb_watershed`
- `geology.geology`, `geology.geology_vb`, `geology.geomorphology`, `geology.geomorphology_outline_web`, `geology.geomorphology_vb`, `geology.geomorphology_vb_web`, `geology.lineament`, `geology.lineament_vb`
- `mining.expired_mining_lease`, `mining.mining_lease`, `mining.mining_2000`, `mining.mining_2005`, `mining.mining_2010`, `mining.mining_2015`, `mining.mining_2020`, `mining.mining_2025`
- `transport.primary_secondary_teritory_trunk`, `transport.railways_clip`, `transport.road_network_web`, `transport.roads_clip`

The raster catalog uses relative storage paths such as `cog/air_pollution/Air_pollution.tif`, `cog/bare_soil_index/BSI_2000`. Do not rewrite catalog entries without checking consumers. Physical directory on Linux is uppercase `COG`, and file names are case-sensitive.

### Raster themes

| Folder | File naming observed |
|---|---|
| air_pollution | Air_pollution.tif; APSI.tif |
| bare_soil_index | BSI_2000 ... BSI_2025 (extensionless names in source) |
| elevation | Elevation_Web.tif; catalog also references Elevation.tif |
| lst | LST_2000 ... LST_2025 |
| lulc | Land_Use_Land_Cover_2010.tif, 2015, 2020, 2025 |
| ndvi | NDVI_2000 ... NDVI_2025 |
| settlement | files present in local COG inventory; verify exact names |
| soil erosion | Vijayanagara_Ballari_Soil; Vijayanagara_Ballari_Soil_Erosion |
| vegetation_loss | Vegetation_loss_2000_2025.tif |
| water_env | Drainage_Density; Turbidity_Index_2025; Wateebody_Shrinkage_2025 (recorded spelling) |

The local COG inventory was 130 files recursively, including ancillary files, and the full COG upload was reported completed. Do not assume 130 raster themes or 130 catalog records; verify actual counts and file checksums. Historical timeline uses 2000, 2005, 2010, 2015, 2020, 2025. LULC source definitions observed for 2010 onward only; do not invent earlier LULC data.

Class semantics: standard ordinal classified environmental rasters such as Drainage Density use 1=Very Low, 2=Low, 3=Moderate, 4=High, 5=Very High. Vegetation Loss is a documented exception: 1=Severe Loss through 5=High Gain. Preserve thematic class mappings and year-specific LULC legends (2025 has no class 4; mining=6). Verify other themes in source rather than generalizing.

## 7. Implemented application functionality

The MVP was developed locally and user-tested in production. Startup defaults: satellite, district boundary and present mining lease on; other thematic layers off. Features recorded:

- Interactive 2D map, layer toggles, basemap and timeline.
- Administrative, transport, mining, geology and environmental vector layers.
- Historical raster display for LULC, NDVI, LST, BSI and other available themes.
- Search and feature inspection; mining lease selection and assessment.
- Lease metadata (mine name/code, mineral, holder, area and centroid).
- Environmental location context including taluk, district, watershed, nearest mine, road, railway and drainage.
- Model-derived weather and AQI, situation assessment and risk drivers.
- GIS environmental risk, historical trend, action guidance and management interpretation.
- Change Hotspot visualization, hotspot grid and point sampling.
- Add to Watchlist, notes/status, View on Map, CSV export.
- Watchlist persists via browser localStorage; it is not a shared server-side inspection database.
- UI has Explore 3D and Scenario Mode controls; maturity of all associated functionality has not been independently verified. Do not claim a complete 3D simulation or scenario engine.

### Research safeguards

Record data provenance, observation dates, classification method, coordinate systems, resolution, NoData handling, assumptions and score weights. Treat thresholds as research settings. Do not imply live satellite coverage or sensor readings. Establish evaluation against reference datasets and documented uncertainty before claiming scientific validity. Publish only data that may lawfully be shared; review lease contact fields before exposing them.

## 8. Development history and known changes

1. Local MVP built in Windows using React/Vite, FastAPI, PostgreSQL/PostGIS, TiTiler and pg_tileserv.
2. Historical assessment, hotspot grid, inspection and watchlist workflows added and UI readability improved.
3. Windows Rasterio/PROJ conflict diagnosed: PostgreSQL's PROJ database was incompatible with Rasterio. Fixed in local startup by setting PROJ_DATA/PROJ_LIB to Rasterio's bundled `proj_data` directory. A test BSI change grid returned 526 valid points, 143 hotspots, 92 improvements, 291 stable (specific test, not a general scientific result).
4. Startup scripts and environment-driven service base URLs introduced. Known commits include `28bd568` (Prepare project startup and service URLs for deployment) and `6259888` (Persist inspection watchlist across browser sessions). CORS updated for local Vite preview port 4173 and pushed. Exact current Git revision must be verified.
5. Local production build and preview tested.
6. EC2 Ubuntu deployed; database restored and raster data uploaded separately.
7. FastAPI, TiTiler and pg_tileserv configured as persistent systemd services.
8. React production build and Nginx reverse proxy configured.
9. Resolved Nginx home-directory permission error, relative MapLibre URL error, Windows raster paths, PostgreSQL authentication and PostgreSQL cluster collision after reboot.
10. Reboot validation repeated successfully after PostgreSQL startup correction.
11. Elastic IP assigned, DuckDNS configured, free Let's Encrypt HTTPS installed, frontend rebuilt against HTTPS domain.
12. User reported all core application functions working; Chrome-extension errors treated as browser-extension issues, and a viewport warning deferred.
13. Deployment documentation completed (Word document and DEPLOYMENT.md generated in previous chat).
14. Backup/recovery phase initiated as a plan; execution not yet confirmed.

## 9. Production operational configuration

### AWS network and access

Inbound rules: SSH TCP 22 restricted to approved source(s), including EC2 Instance Connect managed prefix list if needed; HTTP TCP 80 and HTTPS TCP 443 public for the deployed site. No public inbound 5432, 7800, 7801, 8000 or 8001. Verify actual rules on the instance's attached security group. Public application endpoints need an access-control review, independent of firewall restrictions.

SSH from Windows PowerShell (replace key path with actual local path):

```powershell
ssh -i "$env:USERPROFILE\Downloads\mining-digital-twin-key.pem" ubuntu@52.65.13.198
```

The browser EC2 Instance Connect terminal was used for many steps. It occasionally duplicated pasted commands. Prefer one command at a time or use VS Code Remote SSH / PowerShell. Do not type shell commands into a `less` pager; use `q` to exit or `--no-pager`.

### PostgreSQL 18: critical reboot rule

The local dump came from PostgreSQL 18.4, custom archive format 1.16. PostgreSQL 16 pg_restore could not read it. PostgreSQL 18 was installed using PGDG packages. Initial restoration was on port 5433, then cluster moved to 5432. PostgreSQL 19 client/packages were also observed; default `psql --version` is not proof of the running server version. Use explicit PG18 binary paths.

```bash
sudo pg_lsclusters
sudo -u postgres /usr/lib/postgresql/18/bin/psql -p 5432 -d minetwin -c 'SELECT version();'
```

Expected: `16 main 5432 down`, `18 main 5432 online`.

`/etc/postgresql/16/main/start.conf` must be `manual`; `/etc/postgresql/18/main/start.conf` must be `auto`. A previous reboot started PG16 first, causing PG18 bind failure, API password errors and vector 502 errors. The following repair was applied successfully:

```bash
sudo pg_ctlcluster 16 main stop
echo manual | sudo tee /etc/postgresql/16/main/start.conf
echo auto | sudo tee /etc/postgresql/18/main/start.conf
sudo systemctl daemon-reload
sudo pg_ctlcluster 18 main start
sudo systemctl restart minetwin-backend minetwin-pgtileserv
```

Only run this repair if diagnostics confirm the collision and PG16 is not needed by another application. Never delete or drop the old cluster casually.

### Backend environment

`backend/main.py` defines `BASE_DIR = Path(__file__).resolve().parent.parent` and calls `load_dotenv(BASE_DIR / '.env')`. Its `get_db_connection()` uses `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`. Production environment file is `/home/ubuntu/mining-digital-twin/.env` with mode 600.

```dotenv
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=minetwin
DB_USER=postgres
DB_PASSWORD=<recover securely or rotate; never commit>
```

The production setup used the postgres superuser password generated on AWS. It works but is not ideal. Plan a dedicated least-privilege application role later, after backups and tests. Do not reset the current password unnecessarily. Do not send real secrets into Codex chats or logs.

### systemd services (recorded definitions)

FastAPI: `/etc/systemd/system/minetwin-backend.service`

```ini
[Unit]
Description=Mining Digital Twin FastAPI Backend
After=network.target postgresql.service
[Service]
User=ubuntu
Group=ubuntu
WorkingDirectory=/home/ubuntu/mining-digital-twin/backend
Environment="PATH=/home/ubuntu/mining-digital-twin/backend/.venv/bin"
ExecStart=/home/ubuntu/mining-digital-twin/backend/.venv/bin/python -m uvicorn main:app --host 127.0.0.1 --port 8001
Restart=always
RestartSec=5
[Install]
WantedBy=multi-user.target
```

TiTiler: `/etc/systemd/system/minetwin-titiler.service`

```ini
[Unit]
Description=Mining Digital Twin TiTiler Service
After=network.target
[Service]
User=ubuntu
Group=ubuntu
WorkingDirectory=/home/ubuntu/mining-digital-twin
Environment="PATH=/home/ubuntu/mining-digital-twin/titiler-venv/bin"
ExecStart=/home/ubuntu/mining-digital-twin/titiler-venv/bin/python -m uvicorn titiler.application.main:app --host 127.0.0.1 --port 8000
Restart=always
RestartSec=5
[Install]
WantedBy=multi-user.target
```

pg_tileserv: `/etc/systemd/system/minetwin-pgtileserv.service`

```ini
[Unit]
Description=Mining Digital Twin pg_tileserv
After=network.target postgresql.service
[Service]
User=postgres
Group=postgres
WorkingDirectory=/opt/pg_tileserv
Environment="DATABASE_URL=postgresql:///minetwin"
ExecStart=/opt/pg_tileserv/pg_tileserv
Restart=always
RestartSec=5
[Install]
WantedBy=multi-user.target
```

These are recorded setup definitions; inspect actual units and drop-ins using `systemctl cat` before restoring. The pg_tileserv working directory is important for its assets. It uses the postgres Linux user and local Unix socket. Restrict exposed tables/fields and switch to least-privilege credentials as future hardening.

### Nginx and HTTPS

Current server name: `minetwinenvironment.duckdns.org`. Certbot modified the configuration automatically. Original routing behavior to preserve:

```nginx
root /home/ubuntu/mining-digital-twin/frontend/dist;
index index.html;
location / { try_files $uri $uri/ /index.html; }
location /api/ { proxy_pass http://127.0.0.1:8001/api/; }
location /titiler/ { proxy_pass http://127.0.0.1:8000/; }
location /tiles/ { proxy_pass http://127.0.0.1:7800/; }
```

The actual locations also set proxy HTTP version and forwarded host/protocol/address headers. An additional regex location for schema-prefixed pg_tileserv paths was added or proposed during debugging; verify whether it exists in the actual file. Do not overwrite Certbot's live configuration with the simplified excerpt above.

Nginx originally returned 500 because `/home/ubuntu` was mode 750 and `www-data` could not traverse it. `chmod o+x /home/ubuntu` made it mode 751 and resolved access. Future improvement: serve static build from a dedicated `/var/www/` directory or narrow ACLs, not broad home permissions.

DNS: DuckDNS free subdomain points to Elastic IP `52.65.13.198`. No dynamic updater required while IP remains stable. The DuckDNS token was visible in an earlier screenshot; rotate it in the provider account and keep it out of files/chats.

HTTPS certificate was obtained by:

```bash
sudo certbot --nginx -d minetwinenvironment.duckdns.org
```

Recorded expiry: 27 February 2027 (initial certificate). Certbot timer configured automatic renewal; verify it periodically with:

```bash
systemctl list-timers --all | grep certbot
sudo certbot certificates
sudo certbot renew --dry-run
```

Do not share private certificate keys. The certificate directory is `/etc/letsencrypt/live/minetwinenvironment.duckdns.org/`.

### Frontend environment and raster portability

Current AWS `frontend/.env.production`:

```dotenv
VITE_API_BASE_URL=https://minetwinenvironment.duckdns.org
VITE_TITILER_BASE_URL=https://minetwinenvironment.duckdns.org/titiler
VITE_PG_TILESERV_BASE_URL=https://minetwinenvironment.duckdns.org/tiles
VITE_RASTER_ROOT=/home/ubuntu/mining-digital-twin/Data/COG
```

These are public build-time settings, not secrets. Keep environment-specific files out of Git and publish safe `.env.example` templates. Vite exposes VITE_* variables to the browser. Never put private credentials in them.

Local Windows service bases previously used:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8001
VITE_TITILER_BASE_URL=http://127.0.0.1:8000
VITE_PG_TILESERV_BASE_URL=http://127.0.0.1:7800
VITE_RASTER_ROOT=D:/AGSRT Project/mining-digital-twin/Data/COG
```

MapView.jsx was edited directly on AWS: all original Windows raster path prefixes were replaced by `RASTER_ROOT + '/...'`. Final AWS fallback was `/home/ubuntu/mining-digital-twin/Data/COG` because the environment value was not being used in an earlier build. Reconcile this portably in Git (prefer explicit environment configuration, with clear missing-value behavior and Windows/AWS examples). Do not blindly merge the AWS fallback into local Windows code. The API code already appends `/api/...`; API base must be origin, not `/api`. MapLibre tile requests require absolute URLs in the observed setup. Rebuild when changing Vite variables.

```bash
cd /home/ubuntu/mining-digital-twin/frontend
source ~/.bashrc
node --version
npm ci
npm run build
sudo nginx -t && sudo systemctl reload nginx
```

Use npm ci only when the lockfile is correct; review dependency changes before installing. The initial npm install reported one critical vulnerability; audit details were not captured/resolved. Do not run `npm audit fix --force` on live code. Review `npm audit` on a branch. Bundle size warning (~1.3 MB minified JS) is not a build failure.

## 10. Routine health checks

Run in AWS Ubuntu terminal:

```bash
sudo pg_lsclusters
sudo systemctl is-active nginx minetwin-backend minetwin-titiler minetwin-pgtileserv
sudo nginx -t
curl -fsS http://127.0.0.1:8001/api/mining/lease-summary
curl -fsS 'http://127.0.0.1:8001/api/environment/context?latitude=15.171959704548176&longitude=76.41946871647215'
curl -fsS http://127.0.0.1:7800/index.json
curl -fsS 'http://127.0.0.1:8000/cog/info?url=/home/ubuntu/mining-digital-twin/Data/COG/lulc/Land_Use_Land_Cover_2025.tif'
curl -I https://minetwinenvironment.duckdns.org
```

Check returned JSON content, not just HTTP status. Environment context test previously returned Sonduru, Ballari District; nearest mine JAISING IRON ML 2545, distance 1.21 km; nearest drainage 2.588 km. Results may vary with datasets. The context and lease-summary endpoints returned `status: ok` following the DB authentication fix.

Browser acceptance checks: satellite, district/taluk, lease polygons, transport, geology, LULC, NDVI/LST/BSI, elevation, year switching, search, lease assessment, environmental context, hotspot sampling, watchlist persistence and CSV. Test in regular browser window and inspect network failures. A separate user account/browser/domain has separate localStorage; export watchlists before domain migration.

Logs:

```bash
sudo journalctl -u minetwin-backend -n 100 --no-pager
sudo journalctl -u minetwin-titiler -n 100 --no-pager
sudo journalctl -u minetwin-pgtileserv -n 100 --no-pager
sudo tail -n 50 /var/log/nginx/error.log
sudo ss -ltnp
```

## 11. Troubleshooting history

| Symptom | Recorded cause / action |
|---|---|
| ERR_CONNECTION_TIMED_OUT | Check attached AWS SG, HTTP/HTTPS ports, DNS/IP, Nginx listeners and local curl. |
| Nginx 500 at root | Home directory traversal permissions; inspect namei and error log. |
| API /api/api/... | Incorrect API base `/api`; use origin because code appends /api. |
| MapLibre Failed to parse URL from /tiles/... | Relative URL rejected; set absolute tile/TiTiler base and rebuild. |
| pg_tileserv assets/index.html not found | Wrong working directory; systemd uses /opt/pg_tileserv. |
| Address already in use 7800 or 8001 | Duplicate manual service and systemd process; inspect listener before stopping. |
| Raster 500 with D:/AGSRT path | Windows path embedded in MapView; use configured AWS COG root and rebuild. |
| Raster 500 with correct Linux path | Inspect actual file, permissions, exact casing, GDAL format, TiTiler logs and tile request. |
| fe_sendauth: no password supplied | Root backend .env missing DB credentials. |
| Password authentication failed after reboot; vector 502 | PostgreSQL 16 grabbed 5432, PG18 failed; fix startup policy rather than rotate password. |
| unsupported version (1.16) in file header | PG16 restore binary cannot read PG18 dump; use PG18 utilities. |
| Map cannot fit within canvas ... | Fixed fitBounds padding top/bottom 80, right 350, left 260 too large when DevTools shrinks map. Normal browser worked. Responsive fix deferred; proposed sed change NOT applied per user. |
| chrome-extension://invalid/ ERR_FAILED | Likely browser extension; test incognito; user reported app functioning. |
| EBADENGINE | Node 18 incompatible; NVM Node 22 installed. |
| Duplicate RASTER_ROOT declaration | Browser terminal duplicated paste; removed duplicate, rebuilt. |
| Local rasterio PROJ layout mismatch | Point PROJ_DATA and PROJ_LIB to Rasterio's bundled database in Windows startup. |

## 12. Next phase: backup and recovery (planned)

### Objectives and order

1. Inventory the live server without making changes: available disk, services, versions, Git diff, COG inventory, database counts and configuration locations.
2. Preserve AWS-only source changes before any pull/reset/redeployment.
3. Take a PostgreSQL custom-format logical dump and verify the archive. Protect credentials and any personal data.
4. Back up deployment configuration, package manifests and all irreplaceable data, including COGs and original source data/provenance where available.
5. Copy encrypted/protected backups off the EC2 instance to a separate trusted location (Windows external disk or suitable private object storage). A local EC2 backup alone does not protect against instance/volume loss.
6. Restore the database into a separate test database, compare schemas/counts and run checks. Do not overwrite `minetwin` to test recovery.
7. Document recovery, retention and verification. Automate only after a successful manual backup and test restore.

### First session: read-only inventory

Run in AWS Ubuntu terminal, not the Windows shell:

```bash
cd /home/ubuntu/mining-digital-twin
git status --short
git rev-parse HEAD
git diff --stat
df -h
du -sh Data/COG
find Data/COG -type f | wc -l
sudo pg_lsclusters
sudo systemctl is-active nginx minetwin-backend minetwin-titiler minetwin-pgtileserv
sudo -u postgres /usr/lib/postgresql/18/bin/psql -d minetwin -c "SELECT pg_size_pretty(pg_database_size('minetwin'));"
```

Do not paste unredacted environment files, passwords, tokens or private keys into the conversation. Inspect `git diff` for secrets locally before sharing output.

### Manual database backup example

Proposed commands, not yet confirmed executed. Run after confirming PG18 is active and disk capacity is adequate. Use a unique timestamp and protected directory. Run commands in the same shell; stop if any command fails. Do not delete old backups just to make space without checking off-site copies.

```bash
umask 077
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
BACKUP="$HOME/minetwin_backups/$STAMP"
mkdir -p "$BACKUP/database" "$BACKUP/config"
chmod 700 "$HOME/minetwin_backups" "$BACKUP"
sudo -u postgres /usr/lib/postgresql/18/bin/pg_dump -p 5432 -Fc -d minetwin > "$BACKUP/database/minetwin.backup"
/usr/lib/postgresql/18/bin/pg_restore --list "$BACKUP/database/minetwin.backup" > "$BACKUP/database/archive_inventory.txt"
ls -lh "$BACKUP/database"
```

Check each command exit status before proceeding. The `pg_restore --list` check is not proof that a full restore will succeed. Create a separate restore-test database after checking capacity. Preserve role/ownership and grants separately if needed; global role dumps may contain password hashes and require restricted encrypted storage. Never commit backups to Git.

### Configuration backup

Copy the actual Nginx site, all three systemd units and any drop-ins, PostgreSQL configuration (including startup rules), frontend production environment settings, version inventories, and source patch/commit reference. Inspect contents for secrets. Save sensitive root `.env` and credentials in an encrypted protected backup or a password manager, not in a public handover. For TLS recovery, either securely preserve certificate state or reissue using the same controlled DNS name; do not include private keys in ordinary configuration archives.

Example (same shell as database backup):

```bash
sudo install -m 600 -o ubuntu -g ubuntu /etc/nginx/sites-available/minetwin "$BACKUP/config/nginx-minetwin.conf"
for service in minetwin-backend minetwin-titiler minetwin-pgtileserv; do
  sudo install -m 600 -o ubuntu -g ubuntu "/etc/systemd/system/$service.service" "$BACKUP/config/$service.service"
done
cp frontend/.env.production "$BACKUP/config/frontend.env.production"
chmod 600 "$BACKUP/config/frontend.env.production"
git rev-parse HEAD > "$BACKUP/config/git-revision.txt"
git diff --stat > "$BACKUP/config/git-diff-stat.txt"
```

The source changes themselves must also be saved (reviewed patch or commit), not only the diff statistics. Capture actual dependency versions (`pip freeze` for both venvs, Node/npm versions, package lockfile, PG/PostGIS versions, Nginx and pg_tileserv versions), and record the server security-group rules and DNS settings.

### Data backup and off-site copy

Check sizes first. Preserve the complete `Data/COG` directory including extensionless datasets and sidecar files; don't filter only `*.tif`. Preserve source datasets, derived results, data-processing scripts and licenses where needed. Copy to a separate trusted destination, verify checksums and restrict access. With limited EC2 storage, transfer directly rather than creating multiple large local archives. A backup of the source repo alone does not include ignored data. An EBS snapshot can be an additional recovery mechanism, subject to cost; do not rely on it alone for logical DB recovery.

### Restore drill

After confirming space and that the test DB name is unused, create an isolated database, for example `minetwin_restore_test_20261130`. Do not use `--clean` on production. Restore with PostgreSQL 18 utilities and check PostGIS support. Example for a newly created empty test DB:

```bash
TESTDB=minetwin_restore_test_20261130
sudo -u postgres /usr/lib/postgresql/18/bin/createdb -p 5432 "$TESTDB"
sudo -u postgres /usr/lib/postgresql/18/bin/pg_restore -p 5432 --exit-on-error --no-owner -d "$TESTDB" < "$BACKUP/database/minetwin.backup"
sudo -u postgres /usr/lib/postgresql/18/bin/psql -d "$TESTDB" -c 'SELECT PostGIS_Full_Version();'
sudo -u postgres /usr/lib/postgresql/18/bin/psql -d "$TESTDB" -c 'SELECT count(*) FROM mining.mining_lease;'
sudo -u postgres /usr/lib/postgresql/18/bin/psql -d "$TESTDB" -c 'SELECT count(*) FROM catalog.raster_catalog;'
```

A fresh database name must be chosen if that test DB already exists. Compare all key tables and spatial geometry validity with the source snapshot; verify a representative query and representative raster file. Never point the running production API at the restore test database without an explicit approved plan. Clean up the test DB only after results are recorded and the exact name is confirmed. For full disaster recovery, provision a separate compatible host, restore database/configuration/data, re-create least-privilege credentials, validate locally, and only then switch DNS or associate the IP as appropriate.

### Proposed routine

For a small research deployment with infrequent data edits: daily or weekly logical dump depending on change frequency, a fresh backup before every schema/data update, periodic configuration backups, and raster backup after any data change. Suggested retention: 7 daily, 4 weekly and 3 monthly copies if affordable; adapt to size and research needs. Keep at least one independent copy. Record backup time, size, checksum, exit status, off-site destination and restore-test results. Choose retention and automation with the owner before deleting anything. Set up systemd timers/cron only after manual tests; use locking, restrictive permissions, error logging and a failure notification mechanism. Track disk usage and AWS credit balance.

## 13. Git reconciliation and safe development

**Not yet completed.** The AWS deployment includes direct edits to MapView.jsx that may be absent from Windows and GitHub. The earlier local clean Git status does not establish the current state. Do not run `git reset --hard`, `git clean -fd`, forced checkout, force push, or blind pull on production.

- Inspect Git status, HEAD, tracked diff and ignored files on both Windows and AWS. Capture a reviewed patch or commit of the server-only source edits; exclude secrets and environment files. Preserve an off-site copy before modifying production.
- On Windows, create a development branch and reconcile the portable raster-root changes. Add safe `.env.example` entries and keep both Windows and Linux environments functional. Prefer origin-derived absolute URLs for browser tile requests in a later tested improvement instead of hardcoding the production domain in source.
- Verify `.gitignore` covers `.env`, `.env.*` except safe examples, Data, database dumps, node_modules, dist, venvs, SSH keys, tokens and backup archives. Check `git status` and `git diff --cached` before committing. Do not untrack existing files without understanding their use.
- Run `npm run build`, local API checks and browser regression tests. For Python changes use the correct local virtual environment, e.g. `python -m py_compile backend/main.py`. Do not execute large rewrites based on VS Code lint warnings alone; the working runtime is the reference.
- Review a small commit; push to the private remote only with owner approval. Deploy a known tested revision and preserve rollback source/build/configuration. A successful Git pull does not automatically build Vite or restart FastAPI.
- Add `AGENTS.md`, `DEPLOYMENT.md`, `BACKUP_RECOVERY.md` and this handover as appropriate. Keep sensitive infrastructure details in the private repo or secure notes; do not publish this handover in a public repo without review.

## 14. Production security and reliability backlog

The MVP is functional, not a security-audited production platform. These items are recommended before wider public research distribution, not completed features:

- Highest priority: generic public TiTiler `/cog` routes accept a user-controlled `url` parameter. Restrict to approved raster IDs/paths via a validated server-side interface; prevent arbitrary local-file and remote URL access (including internal/cloud metadata endpoints). Until reviewed, restrict access to trusted researchers rather than publishing the link widely. Check both Nginx and upstream exposure.
- Restrict pg_tileserv to explicitly approved schemas/views and attributes. Metadata observed includes contact fields (mobile, email, address); do not publish personal data unnecessarily. Remove broad schema-prefix routes if not needed after verifying clients. Bind private services to loopback where practical.
- Replace superuser database usage by limited read-only application and tile roles with explicit grants. Do not do this mid-deployment without backup/testing.
- Rotate exposed DuckDNS token; review SSH keys, account access and MFA. Never commit credentials or allow secrets into VITE_* variables. Verify public firewall exposure and certificates.
- Review the unresolved critical npm audit result and pin dependency versions; avoid indiscriminate forced upgrades. Document third-party data licenses and map attribution.
- Add startup dependencies on the actual PG18 cluster after testing; include health checks, resource limits, sensible request timeouts, logging/rotation, backup monitoring and disk/CPU/RAM monitoring. t3.small has limited memory.
- Improve release process: staged frontend builds and atomic deployment, separate static root, rollback plan, small test suite for endpoints, raster path validation and smoke tests.
- Future domain migration: GitHub Education application was pending in the last screenshot, submitted 28 Nov 2026. Once approved, verify current student domain offers and renewal costs; no domain has been claimed. Keep DuckDNS until the new domain resolves, TLS is issued and app works. Update Nginx and frontend environment, rebuild, verify no mixed content, and consider redirects and browser-local watchlist migration. No need to rebuild the database or EC2 from scratch.

## 15. Research development roadmap (proposed, not completed)

| Phase | Scope | Exit criteria |
|---|---|---|
| 1. Operational resilience | Backup, restore drill, Git reconciliation, dependency inventory, security review | Independent backups and reproducible test restore; no secrets exposed; known revision |
| 2. Research data and methodology | Dataset inventory, provenance, CRS/resolution/time coverage, indicator definitions, normalization, weights and missing data | Versioned data dictionary and reproducible methodology |
| 3. Validation | Check spatial context and raster samples against reference GIS outputs, sensitivity analysis of scores, temporal comparisons, uncertainty | Documented test cases, error measures where meaningful, limitations |
| 4. UI robustness | Responsive fitBounds, legends/year coverage, clear unavailable states, export research evidence | Tested normal and narrow viewports, meaningful error handling |
| 5. 3D exploration | Evaluate terrain and 3D geospatial visualization, appropriate elevation and feature layers; preserve 2D workflow | Demonstrated 3D view with documented data/limitations, no fabricated physical simulation |
| 6. Analysis extensions | Reproducible hotspot indicators, lease-level spatial summaries, time-series charts, optional scenario comparisons with explicit assumptions | Validated outputs and documented parameters |
| 7. Research communication | Architecture, methodology, evaluation, limitations, reproducibility package, demo and manuscript | Supervisor/reviewer-ready evidence and reproducible release |

Prioritize phase 1 before adding new features. Work in small steps and request owner approval before expanding the scope. Do not invent research findings, validated risk thresholds, observations or data sources. Potential extensions (WMS/WFS, catalog management interface, 3D integration, shared watchlists) were discussed earlier but not verified complete. Choose only if they advance the research question.

## 16. Instructions for the next Codex or ChatGPT session

This section can be adapted into root `AGENTS.md`. It is project guidance, not model training.

- Read this handover, `DEPLOYMENT.md`, `STARTUP.md`, `README.md`, `.gitignore`, relevant code and Git state before editing. Prefer the real repository and live configuration over historical notes when they differ; report discrepancies.
- The owner prefers step-by-step commands, small changes, verification after each stage, and no unnecessary features. Explicitly label Windows PowerShell vs AWS Ubuntu shell. Do not assume VS Code local terminal is connected to AWS. Do not perform production writes, deployment, schema changes, credential changes or destructive operations without explicit approval.
- Preserve working functionality and current research scope. Avoid rewriting `App.jsx`, `MapView.jsx` and `backend/main.py` broadly. Inspect all relevant call sites before changes to layer URLs, raster configuration, historical year logic or API contracts.
- Never expose secrets. Do not request actual passwords/tokens in chat. Do not commit data, backups, environment files or credentials. Before publishing documentation, remove unnecessary private infrastructure and account details.
- Verify PostgreSQL 18 on 5432; PG16 must not auto-start. Do not start duplicate services. Keep service ports private. Use systemd for AWS services rather than manually running duplicate Uvicorn instances.
- Do not treat console warnings from extensions or narrow map viewports as deployment failures. Diagnose from logs and actual network requests. Distinguish tested behavior from proposed improvements.
- For every change, record the purpose, files edited, commands run, test results, blockers and rollback. Maintain a short progress log in the repository so context survives new conversations.

### Copy-paste first prompt for the new Codex session

```text
Read MINETWIN_MASTER_HANDOVER.md, DEPLOYMENT.md, STARTUP.md, README.md, AGENTS.md (if present), and .gitignore. Inspect the actual repository structure and Git status. Our Ballari-Vijayanagara Mining-Environment Digital Twin is a deployed research MVP. Deployment documentation is complete. We are resuming at Backup and Recovery, not creating a new application.

First do read-only inspection only. Identify existing backup scripts/docs, check tracked and untracked changes, and distinguish Windows local files from AWS-only configuration. Do not assume that VS Code has remote server access. Do not expose or print secrets. Do not change the working frontend/backend/database or run production commands yet.

Propose an incremental plan for preserving AWS-only edits, PostgreSQL 18 logical backups, configuration and COG backups, off-host copies, test-database restore, checksum verification and documentation. Include commands labeled by Windows PowerShell or AWS Ubuntu terminal, disk-space checks, and recovery/rollback safeguards. Prioritize public service security review (especially arbitrary TiTiler URL access and exposed vector attributes). Wait for my approval before executing changes. Report uncertainties and which checks require me to run commands on AWS.
```

## 17. Account migration checklist

Before losing access to the old ChatGPT account:

- Download this Markdown file, the earlier DEPLOYMENT.md and the deployment Word document. Save a copy outside ChatGPT, ideally in the private project repository after reviewing details and in a separate backup location.
- Preserve Windows project folder, private GitHub access/recovery codes, AWS access/MFA and the private EC2 SSH key. Verify access from the account/device you will use going forward. The GitHub Education status and domain offers are tied to the GitHub account, not ChatGPT.
- Preserve PostgreSQL dump, COG and source GIS datasets, scripts, provenance and deployment configs outside the server. Verify actual copies and restore test. Do not rely on this file as data recovery.
- Keep `.env` and other credentials securely separate; rotate the exposed DuckDNS token. Export any browser-local watchlist CSV or records you want to preserve.
- In VS Code place this file in the root of the correct private repo, add or update `AGENTS.md` to point to it, and start a new Codex session with the prompt above.
- Keep a dated progress log and update the handover after each completed phase. If desired, export the old ChatGPT account's conversation data separately using its available account data controls; this Markdown is a synthesized project handover, not a complete transcript/account export.

## 18. Current status register

| Work item | Status as last reported |
|---|---|
| Local MVP and GitHub repo | Completed; current Git diff needs verification |
| EC2, PostGIS, COG transfer | Completed and user-tested |
| Nginx + FastAPI + TiTiler + pg_tileserv | Completed; running configuration needs inventory |
| PostgreSQL 18 startup collision | Fixed, subsequent reboot reported working |
| Elastic IP, DuckDNS, HTTPS | Completed, user reported working |
| Deployment documentation | Completed |
| New operational backups / off-site copies | Planned; execution not confirmed |
| Restore drill on AWS | Planned |
| AWS-local source reconciliation | Pending |
| Least-privilege roles and public service hardening | Pending |
| Research validation and publication | Future |
| Domain migration to student offer | Optional future; approval/availability not confirmed |

**Immediate next action:** perform the read-only inventory in section 12, then make the first protected database backup and preserve server-only changes. Do not start new development before safeguarding the existing research MVP.
