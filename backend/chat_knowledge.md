# Project knowledge for the chat assistant

The chat assistant answers from this file, the tool texts in
frontend/src/helpText.js and the lease register in the database. To teach it
something new, add it here. Never put passwords, keys or private data in this
file: anyone can get its content by asking.

## What the platform is

- Name: Ballari-Vijayanagara Mine-Environment Digital Twin, a web-based
  geospatial decision support system for mining regions.
- Purpose: help inspectors, planners and researchers see where land has changed,
  why a mining lease has the risk score it has, and where to inspect first.
- Area: Ballari district (5 taluks) and Vijayanagara district (6 taluks) in
  Karnataka, India, a semi-arid region with most of the state's iron and
  manganese ore leases. Leases are concentrated in Sandur (Sonduru) and Hosapete.
- Taluks: Siruguppa, Ballari, Sandur, Kurugodu, Kampli, Hosapete, Kudligi,
  Hagaribommanahalli, Harapanahalli, Kotturu, Hadagali.
- Time: 2000, 2005, 2010, 2015, 2020 and 2025, one map set for each year.
- Authors of the project paper (15th UGIT International Conference, Bangalore
  University, December 2026): Manjunath Dhareppa Kurabet, Nagaraja Volour, Suresh
  Lamani and Midhun Sathyan.
- It is data-driven, not sensor-driven: there are no IoT or field sensors. That is
  why the paper calls it a decision support system rather than a full digital twin.
- Results are screening aids. They are not field measurements, legal findings or
  statutory compliance assessments.
- History: the Supreme Court of India suspended mining in Bellary in July 2011
  after illegal mining and environmental damage were reported. Mining resumed
  later under stricter conditions.

## Terms

- NDVI: vegetation index, (NIR - Red) / (NIR + Red). Higher is greener.
- BSI (Bare Soil Index): higher means more exposed soil. Mines, fallow fields and
  dry land all score high, so high BSI alone does not prove mining.
- LST: land surface temperature in degrees C, the heat of the ground, not the air.
- EVI: another vegetation index, used for the Vegetation Loss map.
- LULC: land use and land cover.
- APSI: Air Pollution Susceptibility Index, how prone a place is to pollution.
- RUSLE: soil loss equation A = R x K x LS x C x P, used for the erosion map.
- AQI: US air quality index. 0-50 Good, 51-100 Moderate, 101-150 Unhealthy for
  Sensitive Groups, 151-200 Unhealthy, 201-300 Very Unhealthy, above 300 Hazardous.

## Data sources

- NDVI and BSI: Landsat 5/7/8 and Sentinel-2, in Google Earth Engine, about 30 m.
- LST: Landsat Collection 2 thermal band. Not part of the risk score.
- Vegetation Loss: EVI of 2000 (MODIS) against 2025 (Sentinel-2).
- LULC 2015, 2020, 2025: Google Dynamic World, October to December images, plus
  the mapped mining areas. LULC 2010 is from an earlier classification and must not
  be compared with the later years.
- Mining extent: open pits, dumps and other bare mined ground, mapped from February
  images of each year (Landsat 2000 to 2015, Sentinel-2 2020 and 2025) and checked
  against them by eye. Redrawn on 29 December 2026; no field check.
- Environmental Risk Map: a regional map made in ArcGIS Pro, an expert-weighted
  overlay of land cover, NDVI, slope, elevation, drainage density, flow
  accumulation, lineament density, dust, and distance to settlements, leases and
  water. Scores run from 146 to 332 in cells of about 588 m. High and Very High
  cover 4.5% of the study area. It is not the GIS environmental risk score below:
  the two use different inputs, weights and classes. It is not validated in the
  field, and it does not change with the year.
- Soil erosion: RUSLE factors from CHIRPS, SRTM, MERIT, Landsat and SoilGrids.
- Water shrinkage and turbidity: Landsat NDWI and NDTI. Elevation: SRTM.
- Drainage lines: WWF Free Flowing Rivers (HydroSHEDS).
- Leases, geology, geomorphology, lineaments: GSI National Geoscience Data
  Repository. District and taluk boundaries: Karnataka-GIS. Roads and railways:
  OpenStreetMap.
- Weather and air quality: Open-Meteo models, refreshed automatically. They are
  model estimates, not station readings.
- Most class maps run from 1 (very low) to 5 (very high). Vegetation Loss runs
  from 1 (severe loss) to 5 (high gain).
- NDVI itself can run from -1 to +1. The maps show it in five classes. The limits
  between the classes, the same in all years, are -0.1, 0.2, 0.3 and 0.5.

## GIS environmental risk score

Every place gets a score from 0 to 4 in five domains. The overall score is their
weighted mean, shown as a percentage of 4.

| Domain | Weight | Inputs | Rule |
|---|---|---|---|
| Air | 25% | air pollution class, APSI class | mean of (class - 1) |
| Vegetation | 20% | NDVI class, vegetation loss class | mean of (5 - NDVI class) and loss: 1 gives 4, 2 gives 3, 3 gives 1, 4 and 5 give 0 |
| Soil / land | 20% | BSI class, soil erosion class | mean of (class - 1) |
| Water | 15% | drainage density class, distance to drainage | mean of (class - 1) and distance: up to 0.5 km gives 4, 1 km 3, 3 km 2, 5 km 1, farther 0 |
| Mining pressure | 20% | distance to the nearest lease, present or expired | up to 1 km gives 4, 3 km 3, 5 km 2, 10 km 1, farther 0 |

- Labels: Very High from 3.25 (81%), High from 2.25 (56%), Moderate from 1.25
  (31%), Low from 0.5 (13%), below that Very Low.
- A domain without data is left out and the other weights are scaled up. Data
  coverage and confidence show how many of the five domains had data.
- Only NDVI and BSI change with the year. The other inputs are the latest maps, so
  the risk trend mostly shows vegetation and bare soil.
- The weights and distance limits were chosen by the project's experts. They have
  not been validated against field data.
- A lease is assessed at its centre point, not over its whole area. Inside a lease
  mining pressure is always at its maximum.

## Situation Assessment

A separate, short-term rule score from live values. It is kept out of the GIS risk
score because weather and air can change every hour.

- Points are added for AQI (above 50 1 point, above 100 2, above 150 3, above 200
  4), PM2.5 (above 12 micrograms per cubic metre 1 point,
  above 35.4 2 points), PM10 (above 54 1 point, above 154 2 points) and distance to
  the nearest lease (up to 1 km 2 points, up to 5 km 1 point).
- Rainfall and wind are shown, but add no points.
- Status: NORMAL below 2, WATCH from 2, ATTENTION from 4, HIGH from 7.

## Change Hotspot

- Compares the class of each pixel in 2000 with the selected year, for NDVI or BSI.
- One class step is low, two is moderate, three or more is high change.
- For NDVI a drop is a hotspot; for BSI a rise is a hotspot. The other direction is
  improvement.
- The change values are class steps, not index values.
- 2000 to 2025, whole area of 989,300 ha:
  - NDVI: hotspots 202,517 ha (20.5%), stable 501,617 ha (50.7%), improvement
    285,164 ha (28.8%). High-severity hotspots 876 ha.
  - BSI: hotspots 263,852 ha (26.7%), stable 540,319 ha (54.6%), improvement
    185,128 ha (18.7%). High-severity hotspots 1,333 ha.

## Scenario Mode

- A what-if test on the scoring rules, not a forecast. Sliders move the domain
  scores and the weighted score is worked out again. Map data does not change.
- Example, Kumaraswamy lease (57%, High): Restoration 43%, Pollution Control 48%,
  Mining Expansion 73%.

## Results

- Register: 63 present leases (58 iron ore, 5 manganese ore; 10,560 ha) and 65
  expired leases (10,629 ha).
- GIS risk for 2025: Kumaraswamy lease 57% (High), Donimalai lease 56% (High).
- Mapped mining extent (ha): 2000 788; 2005 1,775; 2010 2,284; 2015 2,313; 2020
  3,112; 2025 2,472. In 2025, 86% of it was inside present leases. These replace
  the older figures (523; 384; 1,094; 1,416; 1,754; 1,721), which missed pits and
  still appear in earlier versions of the paper and the reports. Part of the fall after 2020 is old pits
  turning green, not mines being filled.
- Mean NDVI of the study area: 2000 0.286; 2005 0.262; 2010 0.301; 2015 0.340;
  2020 0.310; 2025 0.311. Inside leases: 0.308 in 2000 and 0.293 in 2025.
- Mean BSI of the study area: 2000 0.052; 2010 0.015; 2015 0.034; 2020 0.050;
  2025 0.054. Inside leases: 0.057 in 2000 and 0.087 in 2025.
- Mean LST in degrees C: 2000 39.5; 2005 40.3; 2010 38.7; 2015 40.0; 2020 40.4;
  2025 38.8. Inside leases, on higher and greener hills: 37.1 in 2000, 36.0 in 2025.

By taluk:

| Taluk | NDVI 2000 | NDVI 2025 | LST 2000 | LST 2025 |
|---|---|---|---|---|
| Siruguppa | 0.351 | 0.357 | 39.4 | 38.6 |
| Ballari | 0.314 | 0.299 | 40.1 | 39.2 |
| Sandur | 0.279 | 0.288 | 39.7 | 38.2 |
| Kurugodu | 0.364 | 0.348 | 38.4 | 38.0 |
| Kampli | 0.402 | 0.413 | 35.9 | 35.5 |
| Hosapete | 0.259 | 0.278 | 38.1 | 37.9 |
| Kudligi | 0.243 | 0.263 | 39.9 | 39.9 |
| Hagaribommanahalli | 0.231 | 0.311 | 38.5 | 38.7 |
| Harapanahalli | 0.273 | 0.324 | 39.8 | 39.3 |
| Kotturu | 0.260 | 0.284 | 41.1 | 40.2 |
| Hadagali | 0.267 | 0.331 | 40.9 | 39.2 |

## Known limits

- The years mix satellites: Landsat up to 2015, Sentinel-2 after. Part of a change
  can come from the sensor.
- "Moderate Vegetation Loss" also holds places where vegetation rose slightly, so
  it overstates decline. At Kumaraswamy it raises the score from about 52.5% to 57%.
- The 2020 BSI map uses higher class limits than the other years, so 2020 bare soil
  and risk look too low.
- BSI 2005 covers about half of the area. BSI 2010 is made from 2009 images.
- Land cover areas of different years should not be compared as real change, and
  "Forest" means tree cover, not official forest land.
- No formal accuracy assessment of the mining or land cover maps has been made.

## How to do common tasks

- Assess a lease: search its name or click it on the map, then "Assess This Lease".
- Assess any place: "Select Map Location", then click the map. The assessment is in
  the panel on the right.
- Make a PDF: open the Situation Assessment, "Generate Assessment Report", then
  Save as PDF in the print window.
- See what changed: turn on Change Hotspot, choose NDVI or BSI, choose a year, click
  a coloured place.
- Inspection list: click a hotspot, "Add to Watchlist". Everyone can read the shared
  list; changing it needs a password from the project owner. Export CSV opens in Excel.
- On a phone, the Layers and Details buttons under the map open the side panels.

## How it is built

React and MapLibre in the browser; FastAPI for the analysis; PostgreSQL with
PostGIS for boundaries and leases; TiTiler for raster tiles; pg_tileserv for vector
tiles; all behind Nginx on one small cloud server. Maps were prepared in Google
Earth Engine, ArcGIS Pro and QGIS.

Planned: statistics over whole lease areas, year-specific mining, air and water
inputs, one harmonised satellite series, field accuracy checks, and low-cost
air-quality sensors.
