# Mining–Environment Digital Twin — Codex Project Instructions

## Project Purpose

This repository contains a research-oriented Mining–Environment Digital Twin for the Ballari–Vijayanagara region.

The system combines:

- React / Vite frontend
- MapLibre map interface
- FastAPI backend
- PostgreSQL 18 + PostGIS
- pg_tileserv for vector tiles
- TiTiler for raster/COG services
- Nginx reverse proxy
- AWS EC2 deployment
- DuckDNS + Let's Encrypt HTTPS

The currently deployed research application is:

https://minetwinenvironment.duckdns.org

AWS Elastic IP:

52.65.13.198

---

## Repository Structure

Main folders:

- backend/
  FastAPI backend and spatial/environmental APIs.

- frontend/
  React/Vite frontend.

- frontend/src/App.jsx
  Main application UI and workflow logic.

- frontend/src/MapView.jsx
  MapLibre map layers, vector tiles, raster layers, historical layers, raster rendering and map interaction.

- Data/
  GIS raster and vector datasets.
  This folder is intentionally ignored by Git.

- STARTUP.md
  Local service startup notes.

---

## Production Architecture

Browser
    |
    v
Nginx :80 / :443
    |
    +-- /             -> React production build
    +-- /api/         -> FastAPI 127.0.0.1:8001
    +-- /titiler/     -> TiTiler 127.0.0.1:8000
    +-- /tiles/       -> pg_tileserv 127.0.0.1:7800

PostgreSQL/PostGIS:
- PostgreSQL version: 18
- Database: minetwin
- Port: 5432
- PostgreSQL 16 must remain disabled because it previously caused a port conflict.

Production services:

- nginx
- minetwin-backend
- minetwin-titiler
- minetwin-pgtileserv
- PostgreSQL 18 main cluster

---

## Important Production Paths

AWS project:

/home/ubuntu/mining-digital-twin

Frontend:

/home/ubuntu/mining-digital-twin/frontend

Backend:

/home/ubuntu/mining-digital-twin/backend

Raster root:

/home/ubuntu/mining-digital-twin/Data/COG

pg_tileserv:

/opt/pg_tileserv

---

## Frontend Production Environment

Production uses:

VITE_API_BASE_URL=https://minetwinenvironment.duckdns.org

VITE_TITILER_BASE_URL=https://minetwinenvironment.duckdns.org/titiler

VITE_PG_TILESERV_BASE_URL=https://minetwinenvironment.duckdns.org/tiles

VITE_RASTER_ROOT=/home/ubuntu/mining-digital-twin/Data/COG

Never commit `.env` or `.env.production` when they contain deployment-specific or sensitive information.

---

## Raster Handling

Raster datasets are stored under:

Data/COG

The frontend must never contain hard-coded Windows paths such as:

D:/AGSRT Project/mining-digital-twin/Data/COG

Use:

VITE_RASTER_ROOT

The MapView raster configuration should derive raster paths from:

RASTER_ROOT

Do not replace this with machine-specific paths in committed code.

---

## Vector Tile Handling

pg_tileserv serves vector datasets from PostGIS.

Examples include:

admin.ballari_district
admin.vijayanagara_district
admin.vb_taluk
mining.mining_lease
mining.mining_2025
mining.expired_mining_lease
geology.geology
geology.geology_vb
transport.road_network_web
transport.railways_clip
environment.drainage_network

Frontend vector URLs must use:

VITE_PG_TILESERV_BASE_URL

Production base:

https://minetwinenvironment.duckdns.org/tiles

---

## Backend Database Configuration

FastAPI uses environment variables:

DB_HOST
DB_PORT
DB_NAME
DB_USER
DB_PASSWORD

Production values are stored in the server `.env`.

Never commit database passwords.

The production database is:

minetwin

PostgreSQL 18 is the required server version.

---

## PostgreSQL Startup Rule

This is critical.

PostgreSQL 16 must not automatically start.

Expected cluster state:

16 main -> down
18 main -> online on port 5432

The PostgreSQL 16 start.conf should remain:

manual

PostgreSQL 18 start.conf should remain:

auto

Do not change this unless explicitly requested.

---

## Current Application Features

The deployed MVP supports:

- Satellite basemap
- District and taluk boundaries
- Road and railway layers
- Mining extent
- Present mining leases
- Expired mining leases
- Geology
- Geomorphology
- Lineaments
- LULC
- NDVI
- LST
- Bare Soil Index
- Vegetation Loss
- Air pollution
- Elevation
- Water/environment layers
- Historical timeline
- Mining lease selection
- Environmental assessment
- Situation assessment
- GIS environmental risk
- Risk drivers
- Action guidance
- Management interpretation
- Change hotspot raster
- Hotspot point inspection
- Watchlist
- Browser-local watchlist persistence
- CSV export

Do not remove existing functionality while making new changes unless specifically instructed.

---

## Current Deployment Status

The production deployment is operational.

The following have already been completed:

- AWS EC2 deployment
- PostgreSQL/PostGIS restoration
- raster dataset upload
- FastAPI deployment
- TiTiler deployment
- pg_tileserv deployment
- React production build
- Nginx reverse proxy
- Elastic IP
- DuckDNS
- HTTPS using Let's Encrypt / Certbot
- reboot persistence test
- deployment documentation

Do not repeat deployment setup from scratch unless explicitly requested.

---

## Development Rules

1. Inspect existing code before editing.

2. Prefer minimal changes.

3. Do not redesign working architecture unless requested.

4. Never delete working GIS functionality without explicit approval.

5. Do not modify production database schema unless required.

6. Do not commit:
   - passwords
   - tokens
   - API secrets
   - `.env`
   - database backup files
   - Data/
   - node_modules/
   - Python virtual environments

7. Before modifying App.jsx or MapView.jsx:
   - identify all related functions and layer definitions
   - understand how historical year switching works
   - understand production environment variables

8. After frontend changes run:

npm run build

9. After backend Python changes:
   - verify syntax
   - run relevant API tests
   - inspect backend logs if necessary

10. Never change AWS production configuration automatically unless explicitly instructed.

---

## Verification Commands

Frontend build:

cd frontend
npm run build

Backend status:

sudo systemctl status minetwin-backend

TiTiler status:

sudo systemctl status minetwin-titiler

pg_tileserv status:

sudo systemctl status minetwin-pgtileserv

Nginx:

sudo nginx -t

PostgreSQL:

sudo pg_lsclusters

Expected:

PostgreSQL 18 main online on 5432.

---

## Current Priority

Deployment documentation has been completed.

The next project phase is:

Backup and Recovery.

Required tasks:

1. Database backup routine.
2. Deployment configuration backup.
3. Raster data backup strategy.
4. Recovery procedure.
5. Restore verification.
6. Git cleanup and safe commit.
7. Operational maintenance procedure.

Proceed incrementally and verify each stage before moving to the next.

---

## Codex Behaviour

When working on this project:

- First inspect relevant files.
- Explain what you found.
- Propose a small plan.
- Make only necessary changes.
- Run verification after changes.
- Report exactly what changed.
- Do not assume deployment details that are not present in this file or repository.
- Do not expose secrets.
- Do not rewrite large working files unnecessarily.