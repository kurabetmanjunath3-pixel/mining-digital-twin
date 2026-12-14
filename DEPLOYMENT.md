# Mining–Environment Digital Twin Deployment

## 1. Project Overview

This repository contains the **Mining–Environment Digital Twin** research application for the Ballari–Vijayanagara region.

The deployed system uses:

- React + Vite frontend
- MapLibre map interface
- FastAPI backend
- PostgreSQL 18 + PostGIS
- pg_tileserv for vector tiles
- TiTiler for raster/COG tiles
- Nginx reverse proxy
- AWS EC2
- DuckDNS
- Let's Encrypt / Certbot HTTPS

## 2. Production URL

**Live application**

https://minetwinenvironment.duckdns.org

**AWS Elastic IP**

52.65.13.198

## 3. AWS Environment

- Platform: AWS EC2
- Region: Asia Pacific (Sydney)
- OS: Ubuntu Server 24.04 LTS
- Instance type: t3.small
- Storage: 30 GiB gp3
- Elastic IP: 52.65.13.198
- Internal private IP observed during setup: 172.31.1.81

### Security Group Inbound Rules

Required public inbound rules:

- SSH 22 — restricted to approved source/IP
- HTTP 80 — 0.0.0.0/0
- HTTPS 443 — 0.0.0.0/0

Do **not** expose these ports publicly:

- PostgreSQL 5432
- pg_tileserv 7800
- TiTiler 8000
- FastAPI 8001

## 4. Production Project Paths

Project root:

```text
/home/ubuntu/mining-digital-twin
```

Frontend:

```text
/home/ubuntu/mining-digital-twin/frontend
```

Backend:

```text
/home/ubuntu/mining-digital-twin/backend
```

Raster data:

```text
/home/ubuntu/mining-digital-twin/Data/COG
```

pg_tileserv:

```text
/opt/pg_tileserv
```

## 5. Production Architecture

```text
Browser
   |
   v
Nginx :80 / :443
   |
   +-- /           -> React/Vite production frontend
   +-- /api/       -> FastAPI 127.0.0.1:8001
   +-- /titiler/   -> TiTiler 127.0.0.1:8000
   +-- /tiles/     -> pg_tileserv 127.0.0.1:7800
```

PostgreSQL/PostGIS runs locally on:

```text
127.0.0.1:5432
```

## 6. PostgreSQL / PostGIS

Production database:

```text
minetwin
```

Required PostgreSQL version:

```text
PostgreSQL 18
```

PostGIS is enabled on the production database.

Important database counts verified during deployment included:

- catalog.raster_catalog: 38
- mining.mining_lease: 63
- geology.geology_vb: 14

### Critical Cluster Startup Rule

PostgreSQL 16 must **not** auto-start.

Expected state:

```text
16 main -> down
18 main -> online on port 5432
```

Configuration:

```text
/etc/postgresql/16/main/start.conf -> manual
/etc/postgresql/18/main/start.conf -> auto
```

Check cluster state:

```bash
sudo pg_lsclusters
```

If PostgreSQL 16 starts on 5432 first, PostgreSQL 18 will fail with an address/port conflict.

## 7. Backend Database Environment

FastAPI reads database settings from environment variables:

```text
DB_HOST
DB_PORT
DB_NAME
DB_USER
DB_PASSWORD
```

Production values are stored in the server environment file.

Do **not** commit database passwords or production `.env` files.

## 8. FastAPI Backend

Service name:

```text
minetwin-backend
```

Systemd file:

```text
/etc/systemd/system/minetwin-backend.service
```

Backend address:

```text
127.0.0.1:8001
```

Useful commands:

```bash
sudo systemctl status minetwin-backend --no-pager
sudo systemctl restart minetwin-backend
sudo journalctl -u minetwin-backend -n 100 --no-pager
```

## 9. TiTiler

Service name:

```text
minetwin-titiler
```

Systemd file:

```text
/etc/systemd/system/minetwin-titiler.service
```

Internal address:

```text
127.0.0.1:8000
```

Useful commands:

```bash
sudo systemctl status minetwin-titiler --no-pager
sudo systemctl restart minetwin-titiler
sudo journalctl -u minetwin-titiler -n 100 --no-pager
```

Basic test:

```bash
curl http://127.0.0.1:8000/cog/info
```

A validation response indicating a missing `url` parameter confirms that TiTiler is reachable.

## 10. pg_tileserv

Service name:

```text
minetwin-pgtileserv
```

Systemd file:

```text
/etc/systemd/system/minetwin-pgtileserv.service
```

Internal address:

```text
127.0.0.1:7800
```

Database:

```text
minetwin
```

Useful commands:

```bash
sudo systemctl status minetwin-pgtileserv --no-pager
sudo systemctl restart minetwin-pgtileserv
sudo journalctl -u minetwin-pgtileserv -n 100 --no-pager
```

Tests:

```bash
curl http://127.0.0.1:7800
curl http://127.0.0.1:7800/index.json
```

## 11. Frontend Production Environment

Production frontend environment:

```env
VITE_API_BASE_URL=https://minetwinenvironment.duckdns.org
VITE_TITILER_BASE_URL=https://minetwinenvironment.duckdns.org/titiler
VITE_PG_TILESERV_BASE_URL=https://minetwinenvironment.duckdns.org/tiles
VITE_RASTER_ROOT=/home/ubuntu/mining-digital-twin/Data/COG
```

Do not hard-code local Windows paths in committed frontend code.

The raster root should be read from:

```text
VITE_RASTER_ROOT
```

## 12. Frontend Build and Deploy

From the AWS server:

```bash
cd /home/ubuntu/mining-digital-twin/frontend
npm install
npm run build
sudo systemctl reload nginx
```

Production build output:

```text
frontend/dist
```

## 13. Raster Path Rule

The project previously contained local Windows raster paths such as:

```text
D:/AGSRT Project/mining-digital-twin/Data/COG
```

Production must use:

```text
/home/ubuntu/mining-digital-twin/Data/COG
```

Frontend raster configuration now uses:

```text
RASTER_ROOT
```

derived from:

```text
VITE_RASTER_ROOT
```

## 14. Nginx

Configuration:

```text
/etc/nginx/sites-available/minetwin
```

Enabled site:

```text
/etc/nginx/sites-enabled/minetwin
```

Production server name:

```text
minetwinenvironment.duckdns.org
```

Primary routing:

```text
/          -> frontend/dist
/api/      -> 127.0.0.1:8001
/titiler/  -> 127.0.0.1:8000
/tiles/    -> 127.0.0.1:7800
```

Test:

```bash
sudo nginx -t
```

Reload:

```bash
sudo systemctl reload nginx
```

Status:

```bash
sudo systemctl status nginx --no-pager
```

## 15. DNS

Current free research-domain provider:

```text
DuckDNS
```

Hostname:

```text
minetwinenvironment.duckdns.org
```

It points to:

```text
52.65.13.198
```

Verification:

```bash
getent hosts minetwinenvironment.duckdns.org
```

Expected:

```text
52.65.13.198 minetwinenvironment.duckdns.org
```

## 16. HTTPS / SSL

HTTPS is provided using:

- Let's Encrypt
- Certbot
- Nginx integration

Certificate command used:

```bash
sudo certbot --nginx -d minetwinenvironment.duckdns.org
```

Certificate location:

```text
/etc/letsencrypt/live/minetwinenvironment.duckdns.org/
```

Certbot configured automatic renewal.

Check timer:

```bash
systemctl list-timers | grep certbot
```

Test HTTPS:

```bash
curl -I https://minetwinenvironment.duckdns.org
```

## 17. Reboot Persistence

The following services must remain enabled:

```text
nginx
minetwin-backend
minetwin-titiler
minetwin-pgtileserv
PostgreSQL 18 main
```

Check:

```bash
sudo systemctl is-active nginx
sudo systemctl is-active minetwin-backend
sudo systemctl is-active minetwin-titiler
sudo systemctl is-active minetwin-pgtileserv
sudo pg_lsclusters
```

Expected:

```text
nginx                active
minetwin-backend     active
minetwin-titiler     active
minetwin-pgtileserv  active
PostgreSQL 18 main   online
PostgreSQL 16 main   down
```

## 18. Main Production Validation

After a restart or deployment update, verify:

1. Open:
   https://minetwinenvironment.duckdns.org
2. Satellite basemap loads.
3. District boundary loads.
4. Present Mining Lease loads.
5. Road / railway layers load.
6. At least one geology layer loads.
7. LULC raster loads.
8. NDVI or LST loads.
9. Elevation loads.
10. Mining lease selection works.
11. Environmental context loads.
12. Mining lease summary loads.
13. Change Hotspot works.
14. Watchlist works.
15. No application-level API 500 errors appear in browser console.

## 19. Important API Checks

Mining lease summary:

```bash
curl http://127.0.0.1:8001/api/mining/lease-summary
```

Environment context:

```bash
curl "http://127.0.0.1:8001/api/environment/context?latitude=15.171959704548176&longitude=76.41946871647215"
```

Both should return `status: ok` with additional data.

## 20. Troubleshooting

### Application unavailable

Check:

```bash
sudo systemctl status nginx --no-pager
```

### 502 Bad Gateway for vector layers

Check:

```bash
sudo systemctl status minetwin-pgtileserv --no-pager
curl http://127.0.0.1:7800/index.json
```

Also verify PostgreSQL 18 is online.

### API returns database authentication errors

Check:

```bash
sudo pg_lsclusters
sudo systemctl status minetwin-backend --no-pager
```

Verify PostgreSQL 18 is on port 5432 and production DB environment variables are loaded.

### PostgreSQL 18 fails after reboot

Typical cause:

```text
PostgreSQL 16 started first on port 5432
```

Fix:

```bash
sudo pg_ctlcluster 16 main stop
echo manual | sudo tee /etc/postgresql/16/main/start.conf
echo auto | sudo tee /etc/postgresql/18/main/start.conf
sudo pg_ctlcluster 18 main start
sudo systemctl restart minetwin-backend
sudo systemctl restart minetwin-pgtileserv
```

### Raster 500 errors

Confirm raster path in the browser request is Linux-style:

```text
/home/ubuntu/mining-digital-twin/Data/COG/...
```

and not a local Windows path.

Check TiTiler:

```bash
sudo systemctl status minetwin-titiler --no-pager
```

### Browser console shows `chrome-extension://invalid/`

This is typically caused by a browser extension and is not an application deployment error if the twin itself is functioning normally.

## 21. Git / Security Rules

Never commit:

- `.env`
- `.env.production` with secrets
- database passwords
- API tokens
- private keys
- PostgreSQL backups
- `Data/`
- `node_modules/`
- Python virtual environments
- certificate private keys

The source repository should contain code, documentation, and safe configuration examples only.

## 22. Current Production Status

Deployment completed successfully.

Current production URL:

```text
https://minetwinenvironment.duckdns.org
```

Current Elastic IP:

```text
52.65.13.198
```

Deployment has been validated across:

- frontend
- backend
- PostgreSQL/PostGIS
- pg_tileserv
- TiTiler
- vector layers
- raster layers
- Nginx
- HTTPS
- DNS
- reboot persistence

## 23. Next Phase

Deployment documentation is complete.

The next operational phase is:

**Backup and Recovery**

Planned work:

1. PostgreSQL/PostGIS backup routine
2. Deployment configuration backup
3. Raster data backup strategy
4. Restore procedure
5. Restore verification
6. Git cleanup and safe commit
7. Operational maintenance documentation
