# Earth Engine scripts: what was fixed

These are the scripts from `Data/GEE_Scripts`. The first commit in this folder
holds them unchanged; each fix is a commit of its own. **Nothing has been run in
Earth Engine.** The fixes have only been checked for syntax and for the names of
their exports.

## Read first: class limits that affect the paper

The app compares *class numbers*, and the limits of those classes were not the
same for every year. They were set in ArcGIS Pro, not in these scripts.

| NDVI map | 1 to 2 | 2 to 3 | 3 to 4 | 4 to 5 |
| --- | --- | --- | --- | --- |
| 2000, 2005, 2015 | -0.1 | 0.2 | 0.3 | **0.4** |
| 2010, 2020, 2025 | -0.1 | 0.2 | 0.3 | **0.5** |

A place with NDVI 0.45 in both 2000 and 2025 is class 5 in 2000 and class 4 in
2025, so it counts as a hotspot although nothing changed. Recalculated from the
stored NDVI maps (`Data/Processed/NDVI/NDVI`), 2000 to 2025:

| | Hotspot | Stable | Improvement | Change of -3 or more |
| --- | --- | --- | --- | --- |
| In the paper and the app | 255,617 ha (25.8%) | 469,142 ha (47.4%) | 264,539 ha (26.7%) | 2,319 ha |
| Same limits, class 5 from 0.5 | 202,510 ha (20.5%) | 501,682 ha (50.7%) | 285,093 ha (28.8%) | 874 ha |
| Same limits, class 5 from 0.4 | 214,229 ha (21.7%) | 466,129 ha (47.1%) | 308,927 ha (31.2%) | 2,318 ha |

**Corrected on 14 December 2026, on the laptop and the live site.** In the NDVI maps of 2000, 2005 and
2015, pixels of class 5 with NDVI below 0.5 are now class 4, so all six years use
-0.1, 0.2, 0.3 and 0.5. The app then gives, for 2000 to 2025: hotspot 202,517 ha
(20.5%), stable 501,617 ha (50.7%), improvement 285,164 ha (28.8%), high hotspot
876 ha. The old maps are in `Data/COG/ndvi/_old_2026-12-14`.

Sensors also differ between the years (Landsat to 2015, Sentinel-2 after), which
this table does not correct.

Two more maps have the same kind of problem:

- **Bare Soil Index.** The limits are -0.3, -0.1, 0.1 and 0.2 for 2005, 2010,
  2015 and 2025. In 2000 the first one is -0.2, a small effect. In 2020 they are
  -0.2, 0.1, 0.2 and 0.3, so most of the 2020 map is one class too low and the
  2020 risk score is too low with it.
- **Vegetation Loss.** Its limits are about -0.05, 0.07, 0.15 and 0.27 in EVI
  change. "Moderate Vegetation Loss" therefore includes small increases: in 79%
  of that class, EVI went up. The two loss classes cover 32% of the area, but EVI
  fell by more than 0.1 in only 5%. This map counts in the vegetation score. At
  the Kumaraswamy lease EVI rose by 0.06, yet the app shows "Moderate Vegetation
  Loss" as a risk driver. As "Stable" its score would be 52.5% (Moderate), not
  57% (High).

How the limits were found: the ArcGIS history in `Data/Processed/NDVI/*.tif.xml`
for NDVI 2010 to 2025, and a pixel comparison of the class maps with the value
maps for all the others. Applying the limits of each year gives back the paper's
hotspot area to within 2 ha.

## Changes by script

| Script | What was wrong | What changed | App layer or score if re-run | Figures in the paper |
| --- | --- | --- | --- | --- |
| Mining_Expansion | Non-mining pixels were removed before the years were compared, so both change maps were empty (the stored files hold only 0). Used 2009, while the app shows 2010. | Non-mining is kept as 0. Pixels without a clear image stay "no data" instead of becoming 0, because filling them would turn data gaps into mining change. Year 2010. | Bare Soil Index 2010 (now made from 2009), and so the 2010 score. The mining extents in the app are separate, much smaller polygons and would not change by themselves. | No change to the 2025 or 2000-2025 figures. The 2010 point of a trend can change. |
| NDVI | The statistics table was exported empty. The 2025 window ran to 2027. | The table holds the mean per year. Every window ends in 2025 at the latest. The class limits are written at the top. | NDVI 2025, Change Hotspot, vegetation score. | **Yes**: all hotspot figures, and possibly the risk percentages. |
| LULC | Data for December 2020 was named 2015. The study area was not defined in the script. | One `year` setting drives the dates and the names. The study area is loaded. | None. The app's land cover has six classes including Mining, which Dynamic World does not have. The ArcGIS project `Final_lulc/lulc.aprx` clips files named `LULC_2010_SVM.tif` to `LULC_2025_SVM.tif`, so a support vector machine classification is likely; the sensor is not recorded. **Since 14 December 2026 the 2015, 2020 and 2025 maps come from Dynamic World instead; see below.** | None known. The method text must not name this script as the source. |
| EVI & Vegetation Loss | MODIS (250 m) for 2000-2010 and Sentinel-2 (10 m) for 2015-2025, so the change map mixed two sensors. `S2_SR_HARMONIZED` has no images in 2015. | MODIS for every year, from 18 February (when MODIS starts in 2000), exported at 250 m. | Vegetation Loss, and so the vegetation score, for all years. | **Possibly**: the risk percentages (Donimalai 56%, Sonduru 51%, scenarios). The hotspot figures do not use it. |
| NDWI, Waterbody_shrinkage | Water limit of -0.05, which also takes in wet soil. The class numbers in the app were not explained. | Limit of 0, set in one place. Mapping written down: -1 becomes 5 (shrinkage); 0 and +1 become 3 (no shrinkage). | Waterbody Shrinkage, very slightly: lost water goes from 12.8 to 13.0 km2 on the stored maps. Not part of any score. | No figure known. |
| Watershed | The study area was a rectangle about 70 km north of the districts. | Uses the study area. The header now says what it does: it exports the boundary and does not calculate a watershed. | None. | None known. |
| NDBI | An exact copy of Built-up_extraction. | Calculates NDBI from Landsat for all six years, with statistics and a change map. | None: the app has no NDBI layer. | None. |
| Drainage_network | The comments named HydroRIVERS; the data is WWF Free Flowing Rivers. | Comments only. | None. The drainage layer in the database has the columns of Free Flowing Rivers. | No figure. **Name the right dataset in the paper.** |

The other scripts are unchanged.

## Choices to check

- **MODIS for EVI** gives a fair comparison over time, but one pixel covers about
  6 ha, too coarse for small mines. Landsat would show more detail, but needs a
  correction between Landsat 5 and Landsat 8.
- **Loss and Change maps use class limits chosen in ArcGIS.** If the maps are made
  again, use one set of limits for all years, and let "loss" start below 0.

## Noticed, not changed

- The stored EVI files are 30 m, whole numbers, and include 2015. This script
  could not have made them, so their real source still has to be found. The
  stored Vegetation Loss map also does not equal EVI 2025 minus EVI 2000 from
  those files (they correlate at 0.94).
- Mining_Expansion still takes images to 2027 for "2025". Its limit of BSI > 0.20
  finds bare soil in general: 75,201 ha for 2025, against 2,472 ha of mining
  extent in the app.
- Built-up_extraction treats the GHSL values as percent. They are square metres
  per 100 m cell (0 to 10,000), so "more than 20" means 0.2% built-up.
- On the stored maps, water gain from 2000 to 2025 is about 104 km2, eight times
  the loss. The app's shrinkage layer does not show gain.

## Land cover 2015, 2020 and 2025 (Dynamic World)

Replaced on 14 December 2026, with the Mining class redone on 29 December 2026 from
the redrawn mining extents; 2010 is unchanged. Each map is the most frequent
Dynamic World V1 label per 10 m pixel, then the most frequent label in each 30 m
pixel of the app's grid, from October to December images only: 38 in 2015
(Dynamic World has none earlier that year), 77 in 2020 and 94 in 2025.

| App class | Dynamic World class |
|---|---|
| Water | water |
| Forest | trees |
| Agriculture | crops, flooded vegetation |
| Built-up | built |
| Barren / scrub | shrub and scrub, grass, bare, snow |
| Mining | the whole mining extent of that year, plus bare or built ground inside a lease |

| ha | 2015 | 2020 | 2025 |
|---|---|---|---|
| Water | 25,349 | 36,949 | 38,391 |
| Built-up | 36,087 | 46,152 | 44,039 |
| Barren / scrub | 328,534 | 190,093 | 174,640 |
| Forest | 174,145 | 253,771 | 301,122 |
| Mining | 2,404 | 3,181 | 2,508 |
| Agriculture | 417,977 | 459,242 | 428,688 |
| No data | 4,893 | 0 | 0 |

The three years share a season but not the number of images: half of the 2015
pixels were seen four times or less. "Forest" holds every pixel labelled trees,
so it is not official forest area, and the rise from 2015 to 2025 is not proof of
forest growth. 2010 comes from another method. No accuracy check was made. The old
maps are in `Data/COG/lulc/_old_2026-12-14`; the scripts and data are in
`Data/Processed/LULC_dynamic_world_2026-12-14`. The maps with the first Mining
class (1,616, 1,947 and 1,865 ha) are in `Data/COG/lulc/_old_2026-12-29`.

## Mining extents (redrawn 29 December 2026)

The old outlines missed pits in every year. The worst gap was 2005, where the
whole southern belt (Kumaraswamy, Subbarayanahalli) was absent, so mining seemed
to shrink from 2000 to 2005. The twin now draws `frontend/public/mining-extents/`
instead of the database tables `mining.mining_2000` to `mining.mining_2025`, which
are unchanged.

- Images: February, with cloud and sensor gaps filled from other dry-season dates.
  Landsat 5/7/8 for 2000 to 2015 at 30 m, Sentinel-2 for 2020 and 2025 at 10 m.
- Method: a random forest per year, trained on the old outlines and the ground
  around them. Only ground within 60 m of a lease or 90 m of an old outline can
  count. Patches under 1 ha and strips under about 40 m (haul roads) are left out.
  Pits of the previous map year stay in while they are still mostly bare.
- Checked by eye against the images. There was no field check.

| Year | Old (ha) | New (ha) | New, stricter to looser limit | Inside present leases |
|---|---|---|---|---|
| 2000 | 523 | 788 | 753 to 825 | 70% |
| 2005 | 384 | 1,775 | 1,649 to 1,860 | 65% |
| 2010 | 1,094 | 2,284 | 2,235 to 2,348 | 62% |
| 2015 | 1,416 | 2,313 | 2,250 to 2,392 | 74% |
| 2020 | 1,754 | 3,112 | 3,022 to 3,219 | 77% |
| 2025 | 1,721 | 2,472 | 2,447 to 2,483 | 86% |

The Mining class of the 2015, 2020 and 2025 land cover maps uses these extents too.
