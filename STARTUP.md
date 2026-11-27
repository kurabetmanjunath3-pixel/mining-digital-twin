# Mining–Environment Digital Twin — Startup Guide

## Project Location

```text
D:\AGSRT Project\mining-digital-twin
```

## Startup Order

Always start the system in this order:

1. PostgreSQL / PostGIS
2. pg_tileserv
3. TiTiler
4. FastAPI Backend
5. React Frontend

---

## 1. PostgreSQL / PostGIS

Confirm PostgreSQL 18 is running.

Open **Services** in Windows and check:

```text
postgresql-x64-18
```

Status should be:

```text
Running
```

Main database:

```text
minetwin
```

---

## 2. Start pg_tileserv

pg_tileserv provides vector tiles from PostGIS.

Expected address:

```text
http://127.0.0.1:7800
```

After starting it, open:

```text
http://127.0.0.1:7800
```

If the page loads, pg_tileserv is working.

---

## 3. Start TiTiler

TiTiler provides raster / COG services.

Expected address:

```text
http://127.0.0.1:8000
```

Test:

```text
http://127.0.0.1:8000/docs
```

If the API documentation loads, TiTiler is working.

---

## 4. Start FastAPI Backend

Use:

```text
start_backend.cmd
```

This launcher automatically sets the correct Rasterio PROJ environment before starting FastAPI.

Expected backend:

```text
http://127.0.0.1:8001
```

Expected terminal message:

```text
Application startup complete.
```

Test:

```text
http://127.0.0.1:8001/docs
```

### Important PROJ Note

Do not allow Rasterio to use:

```text
C:\Program Files\PostgreSQL\18\share\contrib\postgis-3.6\proj\proj.db
```

This caused the error:

```text
DATABASE.LAYOUT.VERSION.MINOR mismatch
```

The backend launcher sets Rasterio's own PROJ data directory automatically.

---

## 5. Start React Frontend

Use:

```text
start_frontend.cmd
```

Expected Vite address:

```text
http://localhost:5173
```

If port 5173 is already occupied, Vite may use:

```text
http://localhost:5174
```

Open the URL displayed in the terminal.

---

# Quick System Check

After startup, confirm:

## Base Interface

- Satellite basemap visible
- District Boundary visible
- Present Mining Lease visible

## Mining Lease Assessment

1. Select a mining lease.
2. Click **Assess This Lease**.
3. Confirm:
   - Current Situation
   - GIS Environmental Risk
   - Historical GIS Risk Trend
   - Key Risk Drivers
   - Action Guidance
   - Management Interpretation

## Change Hotspot

1. Turn **Change Hotspot** ON.
2. Select BSI or NDVI.
3. Confirm hotspot raster appears.
4. Confirm hotspot points appear.
5. Click a location.
6. Confirm point change information loads.
7. Confirm **Add to Watchlist** appears.

## Watchlist

Confirm:

- Add location
- Change inspection status
- Add inspection note
- Refresh browser and confirm persistence
- View on Map
- Export CSV

---

# Hotspot API Test

If hotspot points disappear, test:

```powershell
Invoke-RestMethod "http://127.0.0.1:8001/api/environment/change-sample?latitude=15.1115&longitude=76.7957&year=2025&baseline_year=2000&metric=bsi"
```

Expected:

```text
status : ok
```

Then:

```powershell
Invoke-RestMethod "http://127.0.0.1:8001/api/environment/change-grid?year=2025&baseline_year=2000&metric=bsi&grid_size=35"
```

Expected:

```text
status : ok
```

---

# Main Ports

| Service | Port |
|---|---:|
| TiTiler | 8000 |
| FastAPI | 8001 |
| pg_tileserv | 7800 |
| Vite Frontend | 5173 / 5174 |
| PostgreSQL | 5432 |

---

# Git Check

Before making new changes:

```powershell
cd "D:\AGSRT Project\mining-digital-twin"
git status
```

Stable MVP should show:

```text
On branch main
Your branch is up to date with 'origin/main'.

nothing to commit, working tree clean
```

---

# Current Stable MVP

The current baseline includes:

- Satellite basemap
- District and administrative layers
- Mining lease visualization
- Lease environmental assessment
- Historical GIS risk analysis
- Key Risk Drivers
- Dynamic Action Guidance
- Management Interpretation
- Change Hotspot raster
- Hotspot grid points
- Point change analysis
- Watchlist
- Inspection status and notes
- Browser persistence
- View on Map
- CSV export

This version should be treated as the stable MVP baseline.
