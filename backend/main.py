from pathlib import Path
import os
import threading

import httpx
import psycopg
import numpy as np
import rasterio
import rasterio.errors

from rasterio.warp import (
    transform as rio_transform,
    transform_bounds
)
from psycopg.rows import dict_row
from dotenv import load_dotenv
from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from chat import create_router as create_chat_router
from watchlist import create_router as create_watchlist_router


# ============================================================
# ENVIRONMENT
# ============================================================

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env")


# ============================================================
# DIGITAL TWIN REFERENCE LOCATION
# ============================================================

DEFAULT_ENV_LATITUDE = 15.171959704548176
DEFAULT_ENV_LONGITUDE = 76.41946871647215


# ============================================================
# WEATHER CODE DESCRIPTION
# ============================================================

def get_weather_description(code):

    weather_codes = {

        0: "Clear sky",

        1: "Mainly clear",
        2: "Partly cloudy",
        3: "Overcast",

        45: "Fog",
        48: "Rime fog",

        51: "Light drizzle",
        53: "Moderate drizzle",
        55: "Dense drizzle",

        61: "Slight rain",
        63: "Moderate rain",
        65: "Heavy rain",

        71: "Slight snowfall",
        73: "Moderate snowfall",
        75: "Heavy snowfall",

        80: "Slight rain showers",
        81: "Moderate rain showers",
        82: "Violent rain showers",

        95: "Thunderstorm",
        96: "Thunderstorm with hail",
        99: "Severe thunderstorm with hail",
    }

    return weather_codes.get(
        code,
        "Unknown"
    )


# ============================================================
# US AQI DESCRIPTION
# ============================================================

def get_aqi_category(aqi):

    if aqi is None:
        return "Unavailable"

    if aqi <= 50:
        return "Good"

    if aqi <= 100:
        return "Moderate"

    if aqi <= 150:
        return "Unhealthy for Sensitive Groups"

    if aqi <= 200:
        return "Unhealthy"

    if aqi <= 300:
        return "Very Unhealthy"

    return "Hazardous"


# ============================================================
# FASTAPI
# ============================================================

app = FastAPI(
    title="Mining Digital Twin API",
    version="1.0.0"
)


# ============================================================
# CORS
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# DATABASE
# ============================================================

def get_db_connection():

    return psycopg.connect(

        host=os.getenv(
            "DB_HOST",
            "127.0.0.1"
        ),

        port=int(
            os.getenv(
                "DB_PORT",
                "5432"
            )
        ),

        dbname=os.getenv(
            "DB_NAME",
            "minetwin"
        ),

        user=os.getenv(
            "DB_USER"
        ),

        password=os.getenv(
            "DB_PASSWORD"
        )
    )


# Shared watchlist and its sign-in
app.include_router(
    create_watchlist_router(get_db_connection)
)

# Chat assistant
app.include_router(
    create_chat_router(get_db_connection)
)


# ============================================================
# RASTER POINT SAMPLING HELPERS
# ============================================================

def resolve_raster_path(base_path: Path):

    candidates = [
        base_path,
        Path(str(base_path) + ".tif"),
        Path(str(base_path) + ".tiff")
    ]

    for candidate in candidates:

        if candidate.exists():
            return candidate

    return None


# Background values (0, 127, 255...) are not declared as
# nodata in every raster, so check the value itself
def drop_background(
    sample: dict,
    is_valid
):

    if (
        sample.get("available")
        and
        not is_valid(sample["value"])
    ):

        sample["available"] = False
        sample["value"] = None
        sample["reason"] = (
            "Background pixel"
        )


def sample_raster_at_point(
    raster_path: Path,
    latitude: float,
    longitude: float
):

    resolved_path = resolve_raster_path(
        raster_path
    )


    if resolved_path is None:

        return {

            "value":
                None,

            "available":
                False,

            "reason":
                "Raster file not found"
        }


    try:

        with rasterio.open(
            resolved_path
        ) as src:


            # ------------------------------------------------
            # CONVERT WGS84 MAP POINT TO RASTER CRS
            # ------------------------------------------------

            xs, ys = rio_transform(

                "EPSG:4326",

                src.crs,

                [longitude],

                [latitude]
            )


            x = xs[0]
            y = ys[0]


            # ------------------------------------------------
            # CHECK RASTER EXTENT
            # ------------------------------------------------

            if not (

                src.bounds.left
                <= x
                <= src.bounds.right

                and

                src.bounds.bottom
                <= y
                <= src.bounds.top
            ):

                return {

                    "value":
                        None,

                    "available":
                        False,

                    "reason":
                        "Point outside raster extent",

                    "crs":
                        str(src.crs)
                }


            # ------------------------------------------------
            # SAMPLE PIXEL
            # ------------------------------------------------

            sample = next(

                src.sample(
                    [(x, y)],
                    indexes=1,
                    masked=True
                )
            )


            value = sample[0]


            # ------------------------------------------------
            # NODATA CHECK
            # ------------------------------------------------

            if np.ma.is_masked(
                value
            ):

                return {

                    "value":
                        None,

                    "available":
                        False,

                    "reason":
                        "NoData pixel",

                    "crs":
                        str(src.crs)
                }


            value = float(value)


            if (

                src.nodata is not None

                and

                np.isclose(
                    value,
                    float(src.nodata)
                )
            ):

                return {

                    "value":
                        None,

                    "available":
                        False,

                    "reason":
                        "NoData pixel",

                    "crs":
                        str(src.crs)
                }


            if value.is_integer():

                value = int(value)


            return {

                "value":
                    value,

                "available":
                    True,

                "crs":
                    str(src.crs),

                "file":
                    resolved_path.name
            }


    except Exception as exc:

        return {

            "value":
                None,

            "available":
                False,

            "reason":
                str(exc)
        }

# ============================================================
# RASTER GRID ALIGNMENT HELPER
# ============================================================

def get_raster_grid_info(
    raster_path: Path
):

    resolved_path = (
        resolve_raster_path(
            raster_path
        )
    )


    if resolved_path is None:

        return {

            "available":
                False,

            "reason":
                "Raster file not found"
        }


    with rasterio.open(
        resolved_path
    ) as src:

        return {

            "available":
                True,

            "file":
                str(resolved_path),

            "crs":
                str(src.crs),

            "width":
                src.width,

            "height":
                src.height,

            "transform": [

                src.transform.a,
                src.transform.b,
                src.transform.c,
                src.transform.d,
                src.transform.e,
                src.transform.f

            ],

            "bounds": [

                src.bounds.left,
                src.bounds.bottom,
                src.bounds.right,
                src.bounds.top

            ],

            "nodata":
                src.nodata,

            "dtype":
                src.dtypes[0],

            "bands":
                src.count

        }


# ============================================================
# ROOT
# ============================================================

@app.get("/")
def root():

    return {

        "status":
            "ok",

        "service":
            "Mining Digital Twin API"
    }


# ============================================================
# API HEALTH
# ============================================================

@app.get("/api/health")
def health():

    return {

        "status":
            "healthy"
    }


# ============================================================
# DATABASE HEALTH
# ============================================================

@app.get("/api/db-health")
def database_health():

    try:

        with get_db_connection() as conn:

            with conn.cursor() as cur:

                cur.execute(
                    """
                    SELECT
                        current_database(),
                        current_user,
                        PostGIS_Version();
                    """
                )

                row = cur.fetchone()


        return {

            "status":
                "connected",

            "database":
                row[0],

            "user":
                row[1],

            "postgis":
                row[2]
        }


    except Exception as exc:

        return {

            "status":
                "error",

            "message":
                str(exc)
        }

# ============================================================
# MINING LEASE SUMMARY
# ============================================================

@app.get("/api/mining/lease-summary")
def mining_lease_summary():

    try:

        with get_db_connection() as conn:

            with conn.cursor(
                row_factory=dict_row
            ) as cur:

                cur.execute(
                    """
                    SELECT
                        COUNT(*) AS lease_count,
                        COALESCE(
                            SUM(lease_area),
                            0
                        ) AS total_lease_area
                    FROM mining.mining_lease;
                    """
                )

                present = cur.fetchone()


                cur.execute(
                    """
                    SELECT
                        COUNT(*) AS lease_count,
                        COALESCE(
                            SUM(lease_area),
                            0
                        ) AS total_lease_area
                    FROM mining.expired_mining_lease;
                    """
                )

                expired = cur.fetchone()


                cur.execute(
                    """
                    SELECT
                        mineral_na AS mineral,
                        COUNT(*) AS lease_count
                    FROM mining.mining_lease
                    WHERE
                        mineral_na IS NOT NULL
                        AND TRIM(mineral_na) <> ''
                    GROUP BY mineral_na
                    ORDER BY lease_count DESC
                    LIMIT 5;
                    """
                )

                minerals = cur.fetchall()


        return {

            "status": "ok",

            "present": {
                "lease_count":
                    present["lease_count"],

                "total_lease_area":
                    round(
                        float(
                            present[
                                "total_lease_area"
                            ]
                        ),
                        2
                    )
            },

            "expired": {
                "lease_count":
                    expired["lease_count"],

                "total_lease_area":
                    round(
                        float(
                            expired[
                                "total_lease_area"
                            ]
                        ),
                        2
                    )
            },

            "top_minerals": [
                {
                    "mineral":
                        row["mineral"],

                    "lease_count":
                        row["lease_count"]
                }

                for row in minerals
            ]
        }


    except Exception as exc:

        raise HTTPException(
            status_code=500,
            detail=str(exc)
        )

# ============================================================
# GIS ENVIRONMENTAL RASTER SAMPLE
# ============================================================

@app.get("/api/environment/spatial-sample")
def environmental_spatial_sample(

    latitude: float = Query(
        ...,
        ge=-90,
        le=90
    ),

    longitude: float = Query(
        ...,
        ge=-180,
        le=180
    ),

    year: int = Query(
        2025
    )

):

    valid_years = [
        2000,
        2005,
        2010,
        2015,
        2020,
        2025
    ]


    if year not in valid_years:

        raise HTTPException(

            status_code=400,

            detail=(
                "Year must be one of: "
                "2000, 2005, 2010, "
                "2015, 2020, 2025"
            )
        )


    # ========================================================
    # RASTER ROOT
    # ========================================================

    raster_root = (
        BASE_DIR
        / "Data"
        / "COG"
    )


    # ========================================================
    # ACTUAL PROJECT RASTER PATHS
    # ========================================================

    lst_path = (
        raster_root
        / "lst"
        / f"LST_{year}"
    )


    ndvi_path = (
        raster_root
        / "ndvi"
        / f"NDVI_{year}"
    )


    bsi_path = (
        raster_root
        / "bare_soil_index"
        / f"BSI_{year}"
    )

    soil_erosion_path = (
        raster_root
        / "soil erosion"
        / "Vijayanagara_Ballari_Soil_Erosion"
    )


    drainage_density_path = (
        raster_root
        / "water_env"
        / "Drainage_Density"
    )


    air_pollution_path = (
        raster_root
        / "air_pollution"
        / "Air_pollution.tif"
    )


    apsi_path = (
        raster_root
        / "air_pollution"
        / "APSI.tif"
    )


    vegetation_loss_path = (
        raster_root
        / "vegetation_loss"
        / "Vegetation_loss_2000_2025.tif"
    )


    # ========================================================
    # SAMPLE PIXELS
    # ========================================================

    lst_sample = sample_raster_at_point(
        lst_path,
        latitude,
        longitude
    )


    ndvi_sample = sample_raster_at_point(
        ndvi_path,
        latitude,
        longitude
    )


    bsi_sample = sample_raster_at_point(
        bsi_path,
        latitude,
        longitude
    )

    soil_erosion_sample = sample_raster_at_point(
        soil_erosion_path,
        latitude,
        longitude
    )


    drainage_density_sample = sample_raster_at_point(
        drainage_density_path,
        latitude,
        longitude
    )


    air_pollution_sample = sample_raster_at_point(
        air_pollution_path,
        latitude,
        longitude
    )


    apsi_sample = sample_raster_at_point(
        apsi_path,
        latitude,
        longitude
    )


    vegetation_loss_sample = sample_raster_at_point(
        vegetation_loss_path,
        latitude,
        longitude
    )


    # ========================================================
    # CLEAN BACKGROUND PIXELS
    # ========================================================

    # LST background is 0, real values are above it

    drop_background(
        lst_sample,
        lambda value: value > 0
    )


    # All other rasters hold classes 1 to 5

    for class_sample in (
        ndvi_sample,
        bsi_sample,
        soil_erosion_sample,
        drainage_density_sample,
        air_pollution_sample,
        apsi_sample,
        vegetation_loss_sample
    ):

        drop_background(
            class_sample,
            lambda value: 1 <= value <= 5
        )


    # ========================================================
    # NDVI CLASS LABEL
    # ========================================================

    ndvi_labels = {

        1:
            "Very Low Vegetation",

        2:
            "Low Vegetation",

        3:
            "Moderate Vegetation",

        4:
            "High Vegetation",

        5:
            "Very High Vegetation"
    }


    if ndvi_sample.get(
        "available"
    ):

        ndvi_sample["class_name"] = (
            ndvi_labels.get(
                ndvi_sample["value"],
                "Unknown"
            )
        )


    # ========================================================
    # BSI CLASS LABEL
    # ========================================================

    bsi_labels = {

        1:
            "Very Low Bare Soil",

        2:
            "Low Bare Soil",

        3:
            "Moderate Bare Soil",

        4:
            "High Bare Soil",

        5:
            "Very High Bare Soil"
    }


    if bsi_sample.get(
        "available"
    ):

        bsi_sample["class_name"] = (
            bsi_labels.get(
                bsi_sample["value"],
                "Unknown"
            )
        )


    # ========================================================
    # LST DESCRIPTION
    # ========================================================

    if lst_sample.get(
        "available"
    ):

        lst_value = lst_sample.get(
            "value"
        )

        lst_sample[
            "display_name"
        ] = "Land Surface Temperature"

        lst_sample[
            "unit"
        ] = "Raster value"

        lst_sample[
            "note"
        ] = (
            "Raw LST raster value from the selected year."
        )

            # ========================================================
    # SOIL EROSION CLASS
    # ========================================================

    soil_erosion_labels = {

        1:
            "Very Low",

        2:
            "Low",

        3:
            "Moderate",

        4:
            "High",

        5:
            "Very High"
    }


    if soil_erosion_sample.get(
        "available"
    ):

        soil_erosion_sample[
            "class_name"
        ] = soil_erosion_labels.get(

            soil_erosion_sample.get(
                "value"
            ),

            "Unknown"
        )


    # ========================================================
    # APSI CLASS
    # ========================================================

    apsi_labels = {

        1:
            "Very Low Susceptible",

        2:
            "Low Susceptible",

        3:
            "Moderate Susceptible",

        4:
            "High Susceptible",

        5:
            "Very High Susceptible"
    }


    if apsi_sample.get(
        "available"
    ):

        apsi_sample[
            "class_name"
        ] = apsi_labels.get(

            apsi_sample.get(
                "value"
            ),

            "Unknown"
        )


    # ========================================================
    # DRAINAGE DENSITY CLASS
    # ========================================================

    drainage_density_labels = {
        1: "Very Low",
        2: "Low",
        3: "Moderate",
        4: "High",
        5: "Very High"
    }

    if drainage_density_sample.get(
        "available"
    ):

        drainage_density_sample[
            "class_name"
        ] = drainage_density_labels.get(
            int(drainage_density_sample.get("value")),
            "Unknown"
        )


    # ========================================================
    # AIR POLLUTION CLASS
    # ========================================================

    air_pollution_labels = {
        1: "Very Low",
        2: "Low",
        3: "Moderate",
        4: "High",
        5: "Very High"
    }

    if air_pollution_sample.get(
        "available"
    ):

        air_pollution_sample[
            "class_name"
        ] = air_pollution_labels.get(
            int(air_pollution_sample.get("value")),
            "Unknown"
        )


        # ========================================================
    # VEGETATION LOSS CLASS
    # ========================================================

    vegetation_loss_labels = {

        1:
            "Severe Vegetation Loss",

        2:
            "Moderate Vegetation Loss",

        3:
            "Stable",

        4:
            "Moderate Vegetation Gain",

        5:
            "High Vegetation Gain"
    }


    if vegetation_loss_sample.get(
        "available"
    ):

        vegetation_loss_sample[
            "class_name"
        ] = vegetation_loss_labels.get(

            vegetation_loss_sample.get(
                "value"
            ),

            "Unknown"
        )

        vegetation_loss_sample[
            "period"
        ] = "2000-2025"
        


    # ========================================================
    # RESPONSE
    # ========================================================

    return {

        "status":
            "ok",

        "location": {

            "latitude":
                latitude,

            "longitude":
                longitude
        },

        "year":
            year,

        "rasters": {

            "lst":
                lst_sample,

            "ndvi":
                ndvi_sample,

            "bsi":
                bsi_sample,

            "soil_erosion":
                soil_erosion_sample,

            "drainage_density":
                drainage_density_sample,

            "air_pollution":
                air_pollution_sample,

            "apsi":
                apsi_sample,

            "vegetation_loss":
                vegetation_loss_sample
        }
    }

# ============================================================
# ENVIRONMENTAL CHANGE SAMPLE
# ============================================================

@app.get("/api/environment/change-sample")
def environmental_change_sample(

    latitude: float = Query(
        ...,
        ge=-90,
        le=90
    ),

    longitude: float = Query(
        ...,
        ge=-180,
        le=180
    ),

    year: int = Query(
        2025
    ),

    baseline_year: int = Query(
        2000
    ),

    metric: str = Query(
        "ndvi"
    )

):

    valid_years = [
        2000,
        2005,
        2010,
        2015,
        2020,
        2025
    ]


    if year not in valid_years:

        raise HTTPException(
            status_code=400,
            detail=(
                "Year must be one of: "
                "2000, 2005, 2010, "
                "2015, 2020, 2025"
            )
        )


    if baseline_year not in valid_years:

        raise HTTPException(
            status_code=400,
            detail=(
                "Baseline year must be one of: "
                "2000, 2005, 2010, "
                "2015, 2020, 2025"
            )
        )


    metric = (
        metric
        .strip()
        .lower()
    )


    if metric not in [
        "ndvi",
        "bsi"
    ]:

        raise HTTPException(
            status_code=400,
            detail=(
                "Metric must be "
                "'ndvi' or 'bsi'"
            )
        )


    raster_root = (
        BASE_DIR
        / "Data"
        / "COG"
    )


    if metric == "ndvi":

        baseline_path = (
            raster_root
            / "ndvi"
            / f"NDVI_{baseline_year}"
        )

        selected_path = (
            raster_root
            / "ndvi"
            / f"NDVI_{year}"
        )

    else:

        baseline_path = (
            raster_root
            / "bare_soil_index"
            / f"BSI_{baseline_year}"
        )

        selected_path = (
            raster_root
            / "bare_soil_index"
            / f"BSI_{year}"
        )


    baseline_sample = (
        sample_raster_at_point(
            baseline_path,
            latitude,
            longitude
        )
    )


    selected_sample = (
        sample_raster_at_point(
            selected_path,
            latitude,
            longitude
        )
    )


    # ========================================================
    # CLEAN BACKGROUND PIXELS
    # ========================================================

    if metric == "ndvi":

        if baseline_sample.get("value") == 0:

            baseline_sample["available"] = False
            baseline_sample["value"] = None
            baseline_sample["reason"] = (
                "Background pixel"
            )


        if selected_sample.get("value") == 0:

            selected_sample["available"] = False
            selected_sample["value"] = None
            selected_sample["reason"] = (
                "Background pixel"
            )


    if metric == "bsi":

        if baseline_sample.get(
            "value"
        ) in [0, 127]:

            baseline_sample["available"] = False
            baseline_sample["value"] = None
            baseline_sample["reason"] = (
                "Background pixel"
            )


        if selected_sample.get(
            "value"
        ) in [0, 127]:

            selected_sample["available"] = False
            selected_sample["value"] = None
            selected_sample["reason"] = (
                "Background pixel"
            )


    baseline_value = (
        baseline_sample.get("value")
    )

    selected_value = (
        selected_sample.get("value")
    )


    if (
        not baseline_sample.get("available")
        or
        not selected_sample.get("available")
        or
        baseline_value is None
        or
        selected_value is None
    ):

        return {

            "status":
                "unavailable",

            "metric":
                metric,

            "baseline_year":
                baseline_year,

            "year":
                year,

            "location": {
                "latitude":
                    latitude,

                "longitude":
                    longitude
            },

            "baseline":
                baseline_sample,

            "selected":
                selected_sample,

            "change":
                None,

            "environmental_effect":
                "Unavailable",

            "hotspot_strength":
                "Unavailable"

        }


    change = (
        float(selected_value)
        -
        float(baseline_value)
    )


    # ========================================================
    # ENVIRONMENTAL INTERPRETATION
    # ========================================================

    if metric == "ndvi":

        if change < 0:

            environmental_effect = (
                "Vegetation degradation"
            )

        elif change > 0:

            environmental_effect = (
                "Vegetation improvement"
            )

        else:

            environmental_effect = (
                "Stable"
            )


    else:

        if change > 0:

            environmental_effect = (
                "Bare-soil increase"
            )

        elif change < 0:

            environmental_effect = (
                "Bare-soil reduction"
            )

        else:

            environmental_effect = (
                "Stable"
            )


    absolute_change = abs(
        change
    )


    if absolute_change == 0:

        hotspot_strength = (
            "No change"
        )

    elif absolute_change <= 1:

        hotspot_strength = (
            "Low"
        )

    elif absolute_change <= 2:

        hotspot_strength = (
            "Moderate"
        )

    else:

        hotspot_strength = (
            "High"
        )


    return {

        "status":
            "ok",

        "metric":
            metric,

        "baseline_year":
            baseline_year,

        "year":
            year,

        "location": {

            "latitude":
                latitude,

            "longitude":
                longitude

        },

        "baseline": {

            "value":
                baseline_value,

            "available":
                True

        },

        "selected": {

            "value":
                selected_value,

            "available":
                True

        },

        "change":
            change,

        "absolute_change":
            absolute_change,

        "environmental_effect":
            environmental_effect,

        "hotspot_strength":
            hotspot_strength

    }

# ============================================================
# WHOLE-AREA ENVIRONMENTAL CHANGE GRID
# ============================================================

@app.get("/api/environment/change-grid")
def environmental_change_grid(

    year: int = Query(
        2025
    ),

    baseline_year: int = Query(
        2000
    ),

    metric: str = Query(
        "ndvi"
    ),

    grid_size: int = Query(
        35,
        ge=10,
        le=60
    )

):

    valid_years = [
        2000,
        2005,
        2010,
        2015,
        2020,
        2025
    ]


    if year not in valid_years:

        raise HTTPException(
            status_code=400,
            detail=(
                "Year must be one of: "
                "2000, 2005, 2010, "
                "2015, 2020, 2025"
            )
        )


    if baseline_year not in valid_years:

        raise HTTPException(
            status_code=400,
            detail=(
                "Baseline year must be one of: "
                "2000, 2005, 2010, "
                "2015, 2020, 2025"
            )
        )


    metric = (
        metric
        .strip()
        .lower()
    )


    if metric not in [
        "ndvi",
        "bsi"
    ]:

        raise HTTPException(
            status_code=400,
            detail=(
                "Metric must be "
                "'ndvi' or 'bsi'"
            )
        )


    raster_root = (
        BASE_DIR
        / "Data"
        / "COG"
    )


    if metric == "ndvi":

        baseline_path = (
            raster_root
            / "ndvi"
            / f"NDVI_{baseline_year}"
        )

        selected_path = (
            raster_root
            / "ndvi"
            / f"NDVI_{year}"
        )

    else:

        baseline_path = (
            raster_root
            / "bare_soil_index"
            / f"BSI_{baseline_year}"
        )

        selected_path = (
            raster_root
            / "bare_soil_index"
            / f"BSI_{year}"
        )


    baseline_path = (
        resolve_raster_path(
            baseline_path
        )
    )

    selected_path = (
        resolve_raster_path(
            selected_path
        )
    )


    if (
        baseline_path is None
        or
        selected_path is None
    ):

        raise HTTPException(
            status_code=404,
            detail=(
                "One or more raster files "
                "could not be found."
            )
        )


    features = []


    hotspot_count = 0
    improvement_count = 0
    stable_count = 0

    low_count = 0
    moderate_count = 0
    high_count = 0


    with rasterio.open(
        baseline_path
    ) as baseline_src, rasterio.open(
        selected_path
    ) as selected_src:


        # ====================================================
        # RASTER BOUNDS IN WGS84
        # ====================================================

        baseline_bounds = (
            transform_bounds(
                baseline_src.crs,
                "EPSG:4326",
                *baseline_src.bounds,
                densify_pts=21
            )
        )


        selected_bounds = (
            transform_bounds(
                selected_src.crs,
                "EPSG:4326",
                *selected_src.bounds,
                densify_pts=21
            )
        )


        west = max(
            baseline_bounds[0],
            selected_bounds[0]
        )

        south = max(
            baseline_bounds[1],
            selected_bounds[1]
        )

        east = min(
            baseline_bounds[2],
            selected_bounds[2]
        )

        north = min(
            baseline_bounds[3],
            selected_bounds[3]
        )


        if (
            west >= east
            or
            south >= north
        ):

            raise HTTPException(
                status_code=400,
                detail=(
                    "Baseline and selected "
                    "rasters do not overlap."
                )
            )


        # ====================================================
        # GRID CENTRES
        # Avoid sampling exactly on raster edges
        # ====================================================

        longitudes = np.linspace(
            west,
            east,
            grid_size + 2
        )[1:-1]


        latitudes = np.linspace(
            south,
            north,
            grid_size + 2
        )[1:-1]


        map_lons = []
        map_lats = []


        for latitude in latitudes:

            for longitude in longitudes:

                map_lons.append(
                    float(longitude)
                )

                map_lats.append(
                    float(latitude)
                )


        # ====================================================
        # CONVERT GRID TO EACH RASTER CRS
        # ====================================================

        baseline_xs, baseline_ys = (
            rio_transform(
                "EPSG:4326",
                baseline_src.crs,
                map_lons,
                map_lats
            )
        )


        selected_xs, selected_ys = (
            rio_transform(
                "EPSG:4326",
                selected_src.crs,
                map_lons,
                map_lats
            )
        )


        baseline_points = list(
            zip(
                baseline_xs,
                baseline_ys
            )
        )


        selected_points = list(
            zip(
                selected_xs,
                selected_ys
            )
        )


        baseline_samples = list(
            baseline_src.sample(
                baseline_points,
                indexes=1,
                masked=True
            )
        )


        selected_samples = list(
            selected_src.sample(
                selected_points,
                indexes=1,
                masked=True
            )
        )


        # ====================================================
        # CLEAN SAMPLE VALUE
        # ====================================================

        def clean_value(
            sample,
            nodata
        ):

            value = sample[0]


            if np.ma.is_masked(
                value
            ):

                return None


            value = float(
                value
            )


            if (
                nodata is not None
                and
                np.isclose(
                    value,
                    float(nodata)
                )
            ):

                return None


            if (
                metric == "ndvi"
                and
                value == 0
            ):

                return None


            if (
                metric == "bsi"
                and
                value in [0, 127]
            ):

                return None


            if value.is_integer():

                return int(value)


            return value


        # ====================================================
        # BUILD GEOJSON FEATURES
        # ====================================================

        for index in range(
            len(map_lons)
        ):

            baseline_value = (
                clean_value(
                    baseline_samples[index],
                    baseline_src.nodata
                )
            )


            selected_value = (
                clean_value(
                    selected_samples[index],
                    selected_src.nodata
                )
            )


            if (
                baseline_value is None
                or
                selected_value is None
            ):

                continue


            change = (
                float(selected_value)
                -
                float(baseline_value)
            )


            absolute_change = abs(
                change
            )


            # ================================================
            # DIRECTION
            # ================================================

            if metric == "ndvi":

                if change < 0:

                    change_status = (
                        "hotspot"
                    )

                    hotspot_count += 1

                elif change > 0:

                    change_status = (
                        "improvement"
                    )

                    improvement_count += 1

                else:

                    change_status = (
                        "stable"
                    )

                    stable_count += 1


            else:

                if change > 0:

                    change_status = (
                        "hotspot"
                    )

                    hotspot_count += 1

                elif change < 0:

                    change_status = (
                        "improvement"
                    )

                    improvement_count += 1

                else:

                    change_status = (
                        "stable"
                    )

                    stable_count += 1


            # ================================================
            # SEVERITY
            # ================================================

            if absolute_change == 0:

                severity = (
                    "none"
                )


            elif absolute_change <= 1:

                severity = (
                    "low"
                )

                low_count += 1


            elif absolute_change <= 2:

                severity = (
                    "moderate"
                )

                moderate_count += 1


            else:

                severity = (
                    "high"
                )

                high_count += 1


            features.append({

                "type":
                    "Feature",

                "properties": {

                    "metric":
                        metric,

                    "baseline_year":
                        baseline_year,

                    "year":
                        year,

                    "baseline_value":
                        baseline_value,

                    "selected_value":
                        selected_value,

                    "change":
                        change,

                    "absolute_change":
                        absolute_change,

                    "change_status":
                        change_status,

                    "severity":
                        severity
                },

                "geometry": {

                    "type":
                        "Point",

                    "coordinates": [
                        map_lons[index],
                        map_lats[index]
                    ]

                }

            })


    return {

        "status":
            "ok",

        "type":
            "FeatureCollection",

        "metric":
            metric,

        "baseline_year":
            baseline_year,

        "year":
            year,

        "grid_size":
            grid_size,

        "bounds": [
            west,
            south,
            east,
            north
        ],

        "summary": {

            "valid_points":
                len(features),

            "hotspots":
                hotspot_count,

            "improvements":
                improvement_count,

            "stable":
                stable_count,

            "low_change":
                low_count,

            "moderate_change":
                moderate_count,

            "high_change":
                high_count
        },

        "features":
            features

    }

# ============================================================
# ENVIRONMENTAL CHANGE RASTER ALIGNMENT
# ============================================================

@app.get("/api/environment/change-alignment")
def environmental_change_alignment(

    year: int = Query(
        2025
    ),

    baseline_year: int = Query(
        2000
    ),

    metric: str = Query(
        "ndvi"
    )

):

    valid_years = [
        2000,
        2005,
        2010,
        2015,
        2020,
        2025
    ]


    if year not in valid_years:

        raise HTTPException(
            status_code=400,
            detail="Invalid year"
        )


    if baseline_year not in valid_years:

        raise HTTPException(
            status_code=400,
            detail="Invalid baseline year"
        )


    metric = (
        metric
        .strip()
        .lower()
    )


    if metric not in [
        "ndvi",
        "bsi"
    ]:

        raise HTTPException(
            status_code=400,
            detail=(
                "Metric must be "
                "'ndvi' or 'bsi'"
            )
        )


    raster_root = (
        BASE_DIR
        / "Data"
        / "COG"
    )


    if metric == "ndvi":

        baseline_path = (
            raster_root
            / "ndvi"
            / f"NDVI_{baseline_year}"
        )

        selected_path = (
            raster_root
            / "ndvi"
            / f"NDVI_{year}"
        )


    else:

        baseline_path = (
            raster_root
            / "bare_soil_index"
            / f"BSI_{baseline_year}"
        )

        selected_path = (
            raster_root
            / "bare_soil_index"
            / f"BSI_{year}"
        )


    baseline_info = (
        get_raster_grid_info(
            baseline_path
        )
    )


    selected_info = (
        get_raster_grid_info(
            selected_path
        )
    )


    if (
        not baseline_info.get(
            "available"
        )
        or
        not selected_info.get(
            "available"
        )
    ):

        return {

            "status":
                "unavailable",

            "metric":
                metric,

            "baseline_year":
                baseline_year,

            "year":
                year,

            "baseline":
                baseline_info,

            "selected":
                selected_info
        }


    crs_match = (
        baseline_info["crs"]
        ==
        selected_info["crs"]
    )


    width_match = (
        baseline_info["width"]
        ==
        selected_info["width"]
    )


    height_match = (
        baseline_info["height"]
        ==
        selected_info["height"]
    )


    transform_match = bool(

        np.allclose(

            baseline_info[
                "transform"
            ],

            selected_info[
                "transform"
            ],

            rtol=0,

            atol=1e-9

        )

    )


    bounds_match = bool(

        np.allclose(

            baseline_info[
                "bounds"
            ],

            selected_info[
                "bounds"
            ],

            rtol=0,

            atol=1e-8

        )

    )


    aligned = all([

        crs_match,
        width_match,
        height_match,
        transform_match,
        bounds_match

    ])


    return {

        "status":
            "ok",

        "metric":
            metric,

        "baseline_year":
            baseline_year,

        "year":
            year,

        "aligned":
            aligned,

        "checks": {

            "crs":
                crs_match,

            "width":
                width_match,

            "height":
                height_match,

            "transform":
                transform_match,

            "bounds":
                bounds_match

        },

        "baseline":
            baseline_info,

        "selected":
            selected_info,

        "recommendation":

            (
                "Direct raster differencing is safe."
                if aligned
                else
                "Rasters must be aligned or reprojected before differencing."
            )

    }
# ============================================================
# TRUE PIXEL-LEVEL ENVIRONMENTAL CHANGE RASTER
# ============================================================

# One build at a time. The server has little memory and no swap, so
# parallel full-size builds could get the whole backend killed.
change_raster_lock = threading.Lock()

# Pixel counts of finished change rasters:
# path -> ((modified time, size), counts)
change_raster_counts = {}


def read_change_raster_counts(
    output_path: Path,
    baseline_path: Path,
    selected_path: Path
):
    """
    Pixels per class in an existing change raster, or None when it is
    missing, older than its sources, damaged or on a different grid.
    """

    try:
        info = output_path.stat()
    except FileNotFoundError:
        return None

    newest_source = max(
        baseline_path.stat().st_mtime,
        selected_path.stat().st_mtime
    )

    if (
        info.st_size == 0
        or
        info.st_mtime < newest_source
    ):
        return None

    signature = (
        info.st_mtime_ns,
        info.st_size
    )

    cached = change_raster_counts.get(
        output_path
    )

    if cached and cached[0] == signature:
        return cached[1]

    counts = np.zeros(
        256,
        dtype=np.int64
    )

    try:

        with rasterio.open(
            baseline_path
        ) as source, rasterio.open(
            output_path
        ) as result:

            if (
                result.dtypes != ("uint8",)
                or
                result.shape != source.shape
                or
                result.crs != source.crs
                or
                not result.transform.almost_equals(
                    source.transform
                )
            ):
                return None

            # Reading every block also proves the file is complete.
            for _, window in result.block_windows(1):

                counts += np.bincount(
                    result.read(
                        1,
                        window=window
                    ).ravel(),
                    minlength=256
                )

    except rasterio.errors.RasterioError:
        return None

    if counts[8:].any():
        return None

    change_raster_counts[output_path] = (
        signature,
        counts
    )

    return counts


def build_change_raster(
    output_path: Path,
    baseline_path: Path,
    selected_path: Path,
    metric: str
):
    """
    Write the 7-class change raster block by block, so memory use stays
    small. The file appears under its real name only when complete.
    """

    partial_path = output_path.with_name(
        output_path.stem + ".partial.tif"
    )

    try:

        with rasterio.open(
            baseline_path
        ) as baseline_src, rasterio.open(
            selected_path
        ) as selected_src:

            # ------------------------------------------------
            # FINAL SAFETY CHECK
            # ------------------------------------------------

            aligned = (
                baseline_src.crs == selected_src.crs
                and
                baseline_src.shape == selected_src.shape
                and
                np.allclose(
                    tuple(baseline_src.transform),
                    tuple(selected_src.transform),
                    rtol=0,
                    atol=1e-9
                )
            )

            if not aligned:

                raise HTTPException(
                    status_code=400,
                    detail=(
                        "Rasters are not aligned. "
                        "Direct differencing stopped."
                    )
                )

            # NDVI: 0 = background
            # BSI:  0 = background, 127 = NoData
            invalid_values = (
                [0]
                if metric == "ndvi"
                else
                [0, 127]
            )

            profile = baseline_src.profile.copy()

            profile.update(
                dtype="uint8",
                count=1,
                nodata=0,
                compress="deflate",
                tiled=True,
                blockxsize=512,
                blockysize=512
            )

            with rasterio.open(
                partial_path,
                "w",
                **profile
            ) as dst:

                for _, window in dst.block_windows(1):

                    baseline = baseline_src.read(
                        1,
                        window=window
                    )

                    selected = selected_src.read(
                        1,
                        window=window
                    )

                    valid = ~(
                        np.isin(baseline, invalid_values)
                        |
                        np.isin(selected, invalid_values)
                    )

                    if baseline_src.nodata is not None:
                        valid &= baseline != baseline_src.nodata

                    if selected_src.nodata is not None:
                        valid &= selected != selected_src.nodata

                    # Negative = worsening, 0 = stable,
                    # positive = improvement. int16 so uint8 cannot
                    # wrap around.
                    change = (
                        selected.astype(np.int16)
                        -
                        baseline.astype(np.int16)
                    )

                    # More bare soil means worsening.
                    if metric == "bsi":
                        change = -change

                    # -3 or less -> 1 (high hotspot), 0 -> 4 (stable),
                    # 3 or more -> 7 (high improvement), no data -> 0
                    change_class = np.where(
                        valid,
                        np.clip(change, -3, 3) + 4,
                        0
                    ).astype(np.uint8)

                    dst.write(
                        change_class,
                        1,
                        window=window
                    )

        os.replace(
            partial_path,
            output_path
        )

    finally:

        partial_path.unlink(
            missing_ok=True
        )


@app.get("/api/environment/change-raster")
def environmental_change_raster(

    year: int = Query(
        2025
    ),

    baseline_year: int = Query(
        2000
    ),

    metric: str = Query(
        "ndvi"
    )

):

    valid_years = [
        2000,
        2005,
        2010,
        2015,
        2020,
        2025
    ]


    if year not in valid_years:

        raise HTTPException(
            status_code=400,
            detail="Invalid year"
        )


    if baseline_year not in valid_years:

        raise HTTPException(
            status_code=400,
            detail="Invalid baseline year"
        )


    metric = (
        metric
        .strip()
        .lower()
    )


    if metric not in [
        "ndvi",
        "bsi"
    ]:

        raise HTTPException(
            status_code=400,
            detail=(
                "Metric must be "
                "'ndvi' or 'bsi'"
            )
        )


    raster_root = (
        BASE_DIR
        / "Data"
        / "COG"
    )


    # ========================================================
    # SOURCE RASTERS
    # ========================================================

    if metric == "ndvi":

        baseline_path = (
            raster_root
            / "ndvi"
            / f"NDVI_{baseline_year}"
        )

        selected_path = (
            raster_root
            / "ndvi"
            / f"NDVI_{year}"
        )


    else:

        baseline_path = (
            raster_root
            / "bare_soil_index"
            / f"BSI_{baseline_year}"
        )

        selected_path = (
            raster_root
            / "bare_soil_index"
            / f"BSI_{year}"
        )


    baseline_path = (
        resolve_raster_path(
            baseline_path
        )
    )


    selected_path = (
        resolve_raster_path(
            selected_path
        )
    )


    if (
        baseline_path is None
        or
        selected_path is None
    ):

        raise HTTPException(
            status_code=404,
            detail=(
                "One or more source "
                "rasters were not found."
            )
        )


    # ========================================================
    # OUTPUT FOLDER
    # ========================================================

    output_dir = (

        BASE_DIR
        / "Data"
        / "Derived"
        / "change_hotspot"
        / metric

    )


    output_dir.mkdir(
        parents=True,
        exist_ok=True
    )


    output_path = (

        output_dir
        / (
            f"{metric.upper()}_"
            f"Change_{baseline_year}_{year}.tif"
        )

    )


    # ========================================================
    # REUSE THE FINISHED RASTER, OR BUILD IT ONCE
    # ========================================================

    sources = (
        baseline_path,
        selected_path
    )

    counts = read_change_raster_counts(
        output_path,
        *sources
    )

    if counts is None:

        with change_raster_lock:

            # Another request may have built it while this one waited.
            counts = read_change_raster_counts(
                output_path,
                *sources
            )

            if counts is None:

                build_change_raster(
                    output_path,
                    *sources,
                    metric
                )

                counts = read_change_raster_counts(
                    output_path,
                    *sources
                )

    if counts is None:

        raise HTTPException(
            status_code=500,
            detail="The change raster could not be built."
        )


    with rasterio.open(
        baseline_path
    ) as baseline_src:

        raster_width = baseline_src.width

        raster_height = baseline_src.height

        pixel_area_m2 = abs(
            baseline_src.transform.determinant
        )


    # ========================================================
    # SUMMARY
    # ========================================================

    class_counts = {
        class_value: int(counts[class_value])
        for class_value in range(1, 8)
    }


    def pixels_to_hectares(
        pixel_count
    ):

        return round(

            (
                pixel_count
                *
                pixel_area_m2
            )
            /
            10000,

            2

        )


    hotspot_pixels = (

        class_counts[1]
        +
        class_counts[2]
        +
        class_counts[3]

    )


    stable_pixels = (
        class_counts[4]
    )


    improvement_pixels = (

        class_counts[5]
        +
        class_counts[6]
        +
        class_counts[7]

    )


    valid_pixels = (

        hotspot_pixels
        +
        stable_pixels
        +
        improvement_pixels

    )


    return {

        "status":
            "ok",

        "analysis":
            "pixel-level",

        "metric":
            metric,

        "baseline_year":
            baseline_year,

        "year":
            year,

        "raster_path":
            str(output_path),

        "width":
            raster_width,

        "height":
            raster_height,

        "pixel_area_m2":
            pixel_area_m2,

        "valid_pixels":
            valid_pixels,

        "summary": {

            "hotspot_pixels":
                hotspot_pixels,

            "stable_pixels":
                stable_pixels,

            "improvement_pixels":
                improvement_pixels,

            "hotspot_area_ha":
                pixels_to_hectares(
                    hotspot_pixels
                ),

            "stable_area_ha":
                pixels_to_hectares(
                    stable_pixels
                ),

            "improvement_area_ha":
                pixels_to_hectares(
                    improvement_pixels
                )

        },

        "classes": {

            "1": {
                "label":
                    "High Environmental Hotspot",
                "pixels":
                    class_counts[1],
                "area_ha":
                    pixels_to_hectares(
                        class_counts[1]
                    )
            },

            "2": {
                "label":
                    "Moderate Environmental Hotspot",
                "pixels":
                    class_counts[2],
                "area_ha":
                    pixels_to_hectares(
                        class_counts[2]
                    )
            },

            "3": {
                "label":
                    "Low Environmental Hotspot",
                "pixels":
                    class_counts[3],
                "area_ha":
                    pixels_to_hectares(
                        class_counts[3]
                    )
            },

            "4": {
                "label":
                    "Stable",
                "pixels":
                    class_counts[4],
                "area_ha":
                    pixels_to_hectares(
                        class_counts[4]
                    )
            },

            "5": {
                "label":
                    "Low Improvement",
                "pixels":
                    class_counts[5],
                "area_ha":
                    pixels_to_hectares(
                        class_counts[5]
                    )
            },

            "6": {
                "label":
                    "Moderate Improvement",
                "pixels":
                    class_counts[6],
                "area_ha":
                    pixels_to_hectares(
                        class_counts[6]
                    )
            },

            "7": {
                "label":
                    "High Improvement",
                "pixels":
                    class_counts[7],
                "area_ha":
                    pixels_to_hectares(
                        class_counts[7]
                    )
            }

        }

    }

# ============================================================
# GLOBAL SEARCH
# ============================================================

@app.get("/api/search")
def search_features(

    q: str = Query(
        ...,
        min_length=2,
        max_length=100
    ),

    limit: int = Query(
        20,
        ge=1,
        le=50
    )
):

    search_text = q.strip()


    if not search_text:

        return {

            "query":
                q,

            "count":
                0,

            "results":
                []
        }


    params = {

        "query":
            search_text,

        "like":
            f"%{search_text}%",

        "prefix":
            f"{search_text}%",

        "limit":
            limit
    }


    sql = """

    WITH


    -- ========================================================
    -- ROAD NETWORK
    -- ========================================================

    roads AS (

        SELECT

            'road'
                AS category,

            'roadNetwork'
                AS layer_key,


            COALESCE(

                NULLIF(
                    ref,
                    ''
                ),

                NULLIF(
                    name,
                    ''
                ),

                'Road Segment'

            ) AS title,


            COALESCE(

                INITCAP(
                    fclass
                ) || ' road',

                'Road Network'

            ) AS subtitle,


            'transport.road_network_web'
                AS source_table,


            MIN(
                web_id
            )::text
                AS feature_id,


            ST_UnaryUnion(

                ST_Collect(

                    ST_Transform(
                        geom,
                        4326
                    )

                )

            ) AS geom


        FROM

            transport.road_network_web


        WHERE

            COALESCE(
                name,
                ''
            )
                ILIKE %(like)s


            OR


            COALESCE(
                ref,
                ''
            )
                ILIKE %(like)s


            OR


            COALESCE(
                fclass,
                ''
            )
                ILIKE %(like)s


        GROUP BY

            COALESCE(

                NULLIF(
                    ref,
                    ''
                ),

                NULLIF(
                    name,
                    ''
                ),

                'Road Segment'

            ),

            fclass
    ),



    -- ========================================================
    -- RAILWAY
    -- ========================================================

    railway AS (

        SELECT

            'railway'
                AS category,


            'railwayNetwork'
                AS layer_key,


            COALESCE(

                NULLIF(
                    name,
                    ''
                ),

                'Railway Network'

            ) AS title,


            CASE

                WHEN fclass = 'rail'
                    THEN 'Railway'

                ELSE
                    INITCAP(
                        fclass
                    )

            END AS subtitle,


            'transport.railways_clip'
                AS source_table,


            MIN(
                id
            )::text
                AS feature_id,


            ST_UnaryUnion(

                ST_Collect(

                    ST_Transform(
                        geom,
                        4326
                    )

                )

            ) AS geom


        FROM

            transport.railways_clip


        WHERE

            COALESCE(
                name,
                ''
            )
                ILIKE %(like)s


            OR


            COALESCE(
                fclass,
                ''
            )
                ILIKE %(like)s


        GROUP BY

            COALESCE(

                NULLIF(
                    name,
                    ''
                ),

                'Railway Network'

            ),

            fclass
    ),



    -- ========================================================
    -- PRESENT MINING LEASE
    -- ========================================================

    present_lease AS (

        SELECT

            'present_mining_lease'
                AS category,


            'presentMiningLease'
                AS layer_key,


            COALESCE(

                NULLIF(
                    mine_name,
                    ''
                ),

                NULLIF(
                    mine_code,
                    ''
                ),

                'Present Mining Lease'

            ) AS title,


            COALESCE(

                NULLIF(
                    mineral_na,
                    ''
                ),

                'Present Mining Lease'

            ) AS subtitle,


            'mining.mining_lease'
                AS source_table,


            ctid::text
                AS feature_id,


            ST_Transform(
                geom,
                4326
            ) AS geom


        FROM

            mining.mining_lease


        WHERE

            COALESCE(
                mine_name,
                ''
            )
                ILIKE %(like)s


            OR


            COALESCE(
                mine_code,
                ''
            )
                ILIKE %(like)s


            OR


            COALESCE(
                mineral_na,
                ''
            )
                ILIKE %(like)s


            OR


            COALESCE(
                village_na,
                ''
            )
                ILIKE %(like)s


            OR


            COALESCE(
                taluka,
                ''
            )
                ILIKE %(like)s


            OR


            COALESCE(
                district,
                ''
            )
                ILIKE %(like)s
    ),



    -- ========================================================
    -- EXPIRED MINING LEASE
    -- ========================================================

    expired_lease AS (

        SELECT

            'expired_mining_lease'
                AS category,


            'expiredMiningLease'
                AS layer_key,


            COALESCE(

                NULLIF(
                    mine_name,
                    ''
                ),

                NULLIF(
                    mine_code,
                    ''
                ),

                'Expired Mining Lease'

            ) AS title,


            COALESCE(

                NULLIF(
                    mineral_na,
                    ''
                ),

                'Expired Mining Lease'

            ) AS subtitle,


            'mining.expired_mining_lease'
                AS source_table,


            id::text
                AS feature_id,


            ST_Transform(
                geom,
                4326
            ) AS geom


        FROM

            mining.expired_mining_lease


        WHERE

            COALESCE(
                mine_name,
                ''
            )
                ILIKE %(like)s


            OR


            COALESCE(
                mine_code,
                ''
            )
                ILIKE %(like)s


            OR


            COALESCE(
                mineral_na,
                ''
            )
                ILIKE %(like)s


            OR


            COALESCE(
                village_na,
                ''
            )
                ILIKE %(like)s


            OR


            COALESCE(
                taluka,
                ''
            )
                ILIKE %(like)s


            OR


            COALESCE(
                district,
                ''
            )
                ILIKE %(like)s
    ),



    -- ========================================================
    -- TALUK
    -- ========================================================

    taluk AS (

        SELECT

            'taluk'
                AS category,


            'talukBoundary'
                AS layer_key,


            COALESCE(

                NULLIF(
                    kgistalukn,
                    ''
                ),

                'Taluk'

            ) AS title,


            CASE

                WHEN kgisdistri = '12'
                    THEN 'Ballari District'

                WHEN kgisdistri = '31'
                    THEN 'Vijayanagara District'

                ELSE
                    'Administrative Boundary'

            END AS subtitle,


            'admin.vb_taluk'
                AS source_table,


            id::text
                AS feature_id,


            ST_Transform(
                geom,
                4326
            ) AS geom


        FROM

            admin.vb_taluk


        WHERE

            COALESCE(
                kgistalukn,
                ''
            )
                ILIKE %(like)s


            OR


            (

                CASE

                    WHEN kgisdistri = '12'
                        THEN 'Ballari District'

                    WHEN kgisdistri = '31'
                        THEN 'Vijayanagara District'

                    ELSE
                        ''

                END

            )
                ILIKE %(like)s
    ),



    -- ========================================================
    -- WATERSHED
    -- ========================================================

    watershed AS (

        SELECT

            'watershed'
                AS category,


            'watershed'
                AS layer_key,


            CASE

                WHEN hybas_id IS NOT NULL

                    THEN
                        'Watershed ' ||
                        hybas_id::text

                ELSE
                    'Watershed'

            END AS title,


            CASE

                WHEN "order" IS NOT NULL

                    THEN
                        'Hydrological Order ' ||
                        "order"::text

                ELSE
                    'Sub-basin'

            END AS subtitle,


            'environment.vb_watershed'
                AS source_table,


            id::text
                AS feature_id,


            ST_Transform(
                geom,
                4326
            ) AS geom


        FROM

            environment.vb_watershed


        WHERE

            COALESCE(
                hybas_id::text,
                ''
            )
                ILIKE %(like)s


            OR


            COALESCE(
                pfaf_id::text,
                ''
            )
                ILIKE %(like)s
    ),



    -- ========================================================
    -- MERGE RESULTS
    -- ========================================================

    combined AS (

        SELECT *
        FROM roads


        UNION ALL


        SELECT *
        FROM railway


        UNION ALL


        SELECT *
        FROM present_lease


        UNION ALL


        SELECT *
        FROM expired_lease


        UNION ALL


        SELECT *
        FROM taluk


        UNION ALL


        SELECT *
        FROM watershed
    ),



    -- ========================================================
    -- GENERATE CENTER
    -- ========================================================

    spatial_results AS (

        SELECT

            category,

            layer_key,

            title,

            subtitle,

            source_table,

            feature_id,

            geom,


            ST_Centroid(
                geom
            ) AS center


        FROM

            combined


        WHERE

            geom IS NOT NULL


            AND


            NOT ST_IsEmpty(
                geom
            )
    )



    SELECT

        category,


        layer_key,


        title,


        subtitle,


        source_table,


        feature_id,


        ST_AsGeoJSON(
            geom
        )::jsonb
            AS geometry,



        -- ----------------------------------------------------
        -- CENTER
        -- ----------------------------------------------------

        ST_X(
            center
        ) AS longitude,


        ST_Y(
            center
        ) AS latitude,



        -- ----------------------------------------------------
        -- BOUNDS
        -- ----------------------------------------------------

        ST_XMin(
            Box3D(
                geom
            )
        ) AS west,


        ST_YMin(
            Box3D(
                geom
            )
        ) AS south,


        ST_XMax(
            Box3D(
                geom
            )
        ) AS east,


        ST_YMax(
            Box3D(
                geom
            )
        ) AS north,



        -- ----------------------------------------------------
        -- SEARCH PRIORITY
        -- ----------------------------------------------------

        CASE

            WHEN LOWER(
                title
            )
                =
                LOWER(
                    %(query)s
                )

                THEN 0


            WHEN LOWER(
                title
            )
                LIKE
                LOWER(
                    %(prefix)s
                )

                THEN 1


            ELSE 2


        END AS relevance


    FROM

        spatial_results


    ORDER BY

        relevance,

        -- Present leases take the expired leases' place in the
        -- alphabetical order, with expired leases right after them.
        CASE
            WHEN category = 'present_mining_lease'
                THEN 'expired_mining_lease'
            ELSE category
        END,

        (category = 'expired_mining_lease'),

        title


    LIMIT %(limit)s;

    """


    try:

        with get_db_connection() as conn:

            with conn.cursor(
                row_factory=dict_row
            ) as cur:

                cur.execute(
                    sql,
                    params
                )

                rows = cur.fetchall()


        return {

            "query":
                search_text,

            "count":
                len(rows),

            "results":
                rows
        }


    except Exception as exc:

        raise HTTPException(

            status_code=500,

            detail=str(exc)

        ) from exc


# ============================================================
# CURRENT ENVIRONMENTAL CONDITIONS
# ============================================================

@app.get("/api/environment/current")
def current_environment(

    latitude: float = Query(

        DEFAULT_ENV_LATITUDE,

        ge=-90,

        le=90
    ),

    longitude: float = Query(

        DEFAULT_ENV_LONGITUDE,

        ge=-180,

        le=180
    )
):


    # ========================================================
    # API URLS
    # ========================================================

    weather_url = (
        "https://api.open-meteo.com/v1/forecast"
    )


    air_quality_url = (
        "https://air-quality-api.open-meteo.com/v1/air-quality"
    )



    # ========================================================
    # WEATHER PARAMETERS
    # ========================================================

    weather_params = {

        "latitude":
            latitude,


        "longitude":
            longitude,


        "current": (

            "temperature_2m,"

            "relative_humidity_2m,"

            "apparent_temperature,"

            "precipitation,"

            "weather_code,"

            "cloud_cover,"

            "wind_speed_10m,"

            "wind_direction_10m,"

            "wind_gusts_10m"
        ),


        "timezone":
            "Asia/Kolkata"
    }



    # ========================================================
    # AIR QUALITY PARAMETERS
    # ========================================================

    air_params = {

        "latitude":
            latitude,


        "longitude":
            longitude,


        "current": (

            "pm10,"

            "pm2_5,"

            "carbon_monoxide,"

            "nitrogen_dioxide,"

            "sulphur_dioxide,"

            "ozone,"

            "us_aqi,"

            "european_aqi"
        ),


        "timezone":
            "Asia/Kolkata"
    }



    try:


        # ====================================================
        # REQUEST WEATHER + AIR QUALITY
        # ====================================================

        with httpx.Client(
            timeout=10.0
        ) as client:


            # ------------------------------------------------
            # WEATHER
            # ------------------------------------------------

            weather_response = client.get(

                weather_url,

                params=weather_params
            )


            weather_response.raise_for_status()


            weather_data = (
                weather_response.json()
            )



            # ------------------------------------------------
            # AIR QUALITY
            # ------------------------------------------------

            air_response = client.get(

                air_quality_url,

                params=air_params
            )


            air_response.raise_for_status()


            air_data = (
                air_response.json()
            )



        # ====================================================
        # EXTRACT WEATHER VALUES
        # ====================================================

        weather_current = weather_data.get(

            "current",

            {}
        )


        weather_units = weather_data.get(

            "current_units",

            {}
        )



        # ====================================================
        # EXTRACT AIR QUALITY VALUES
        # ====================================================

        air_current = air_data.get(

            "current",

            {}
        )


        air_units = air_data.get(

            "current_units",

            {}
        )



        weather_code = weather_current.get(
            "weather_code"
        )


        us_aqi = air_current.get(
            "us_aqi"
        )



        # ====================================================
        # RESPONSE
        # ====================================================

        return {


            "status":
                "ok",



            # =================================================
            # LOCATION
            # =================================================

            "location": {

                "latitude":
                    latitude,


                "longitude":
                    longitude,


                "timezone":
                    "Asia/Kolkata"
            },



            # =================================================
            # WEATHER
            # =================================================

            "weather": {


                "time":
                    weather_current.get(
                        "time"
                    ),



                "temperature":
                    weather_current.get(
                        "temperature_2m"
                    ),


                "temperature_unit":
                    weather_units.get(
                        "temperature_2m"
                    ),



                "apparent_temperature":
                    weather_current.get(
                        "apparent_temperature"
                    ),



                "humidity":
                    weather_current.get(
                        "relative_humidity_2m"
                    ),


                "humidity_unit":
                    weather_units.get(
                        "relative_humidity_2m"
                    ),



                "precipitation":
                    weather_current.get(
                        "precipitation"
                    ),


                "precipitation_unit":
                    weather_units.get(
                        "precipitation"
                    ),



                "cloud_cover":
                    weather_current.get(
                        "cloud_cover"
                    ),



                "weather_code":
                    weather_code,


                "condition":
                    get_weather_description(
                        weather_code
                    ),



                "wind_speed":
                    weather_current.get(
                        "wind_speed_10m"
                    ),


                "wind_speed_unit":
                    weather_units.get(
                        "wind_speed_10m"
                    ),



                "wind_direction":
                    weather_current.get(
                        "wind_direction_10m"
                    ),


                "wind_direction_unit":
                    weather_units.get(
                        "wind_direction_10m"
                    ),



                "wind_gust":
                    weather_current.get(
                        "wind_gusts_10m"
                    ),


                "wind_gust_unit":
                    weather_units.get(
                        "wind_gusts_10m"
                    )
            },



            # =================================================
            # AIR QUALITY
            # =================================================

            "air_quality": {


                "time":
                    air_current.get(
                        "time"
                    ),



                "pm2_5":
                    air_current.get(
                        "pm2_5"
                    ),


                "pm2_5_unit":
                    air_units.get(
                        "pm2_5"
                    ),



                "pm10":
                    air_current.get(
                        "pm10"
                    ),


                "pm10_unit":
                    air_units.get(
                        "pm10"
                    ),



                "nitrogen_dioxide":
                    air_current.get(
                        "nitrogen_dioxide"
                    ),


                "nitrogen_dioxide_unit":
                    air_units.get(
                        "nitrogen_dioxide"
                    ),



                "sulphur_dioxide":
                    air_current.get(
                        "sulphur_dioxide"
                    ),


                "sulphur_dioxide_unit":
                    air_units.get(
                        "sulphur_dioxide"
                    ),



                "carbon_monoxide":
                    air_current.get(
                        "carbon_monoxide"
                    ),


                "carbon_monoxide_unit":
                    air_units.get(
                        "carbon_monoxide"
                    ),



                "ozone":
                    air_current.get(
                        "ozone"
                    ),


                "ozone_unit":
                    air_units.get(
                        "ozone"
                    ),



                "us_aqi":
                    us_aqi,


                "us_aqi_category":
                    get_aqi_category(
                        us_aqi
                    ),



                "european_aqi":
                    air_current.get(
                        "european_aqi"
                    )
            },



            # =================================================
            # SOURCE
            # =================================================

            "source": {

                "provider":
                    "Open-Meteo",


                "data_type":
                    "Model / API-derived environmental data"
            }
        }



    # ========================================================
    # EXTERNAL API HTTP ERROR
    # ========================================================

    except httpx.HTTPStatusError as exc:

        raise HTTPException(

            status_code=502,

            detail=(

                "Environmental data provider returned "

                f"HTTP {exc.response.status_code}."

            )

        ) from exc



    # ========================================================
    # CONNECTION / NETWORK ERROR
    # ========================================================

    except httpx.RequestError as exc:

        raise HTTPException(

            status_code=502,

            detail=(

                "Unable to connect to environmental data provider: "

                f"{str(exc)}"

            )

        ) from exc



    # ========================================================
    # OTHER ERROR
    # ========================================================

    except Exception as exc:

        raise HTTPException(

            status_code=500,

            detail=(

                "Unexpected environmental API error: "

                f"{str(exc)}"

            )

        ) from exc

# ============================================================
# ENVIRONMENTAL SPATIAL CONTEXT
# ============================================================

@app.get("/api/environment/context")
def environmental_context(

    latitude: float = Query(
        ...,
        ge=-90,
        le=90
    ),

    longitude: float = Query(
        ...,
        ge=-180,
        le=180
    )
):

    sql = """

    WITH

    -- ========================================================
    -- INPUT POINT
    -- ========================================================

    input_point AS (

        SELECT

            ST_SetSRID(
                ST_MakePoint(
                    %(longitude)s,
                    %(latitude)s
                ),
                4326
            ) AS geom
    ),


    -- ========================================================
    -- TALUK / DISTRICT
    -- ========================================================

    taluk_context AS (

        SELECT

            t.id,

            t.kgistalukn
                AS taluk_name,

            CASE

                WHEN t.kgisdistri = '12'
                    THEN 'Ballari District'

                WHEN t.kgisdistri = '31'
                    THEN 'Vijayanagara District'

                ELSE
                    'Unknown District'

            END AS district_name

        FROM

            admin.vb_taluk t,

            input_point p

        WHERE

            ST_Covers(
                ST_Transform(
                    t.geom,
                    4326
                ),
                p.geom
            )

        LIMIT 1
    ),


    -- ========================================================
    -- WATERSHED
    -- ========================================================

    watershed_context AS (

        SELECT

            w.id,

            w.hybas_id,

            w.pfaf_id,

            w."order"
                AS hydrological_order,

            w.sub_area

        FROM

            environment.vb_watershed w,

            input_point p

        WHERE

            ST_Covers(
                ST_Transform(
                    w.geom,
                    4326
                ),
                p.geom
            )

        ORDER BY

            ST_Area(
                ST_Transform(
                    w.geom,
                    32643
                )
            )

        LIMIT 1
    ),


    -- ========================================================
    -- NEAREST MINING LEASE (PRESENT OR EXPIRED)
    -- Present leases were previously ignored, so a point inside
    -- an active lease reported the distance to some expired one.
    -- ========================================================

    nearest_mine AS (

        SELECT
            leases.mine_name,
            leases.mine_code,
            leases.mineral_na,
            leases.district,
            leases.taluka,
            leases.lease_status,
            leases.distance_km
        FROM (

            SELECT
                m.mine_name::text AS mine_name,
                m.mine_code::text AS mine_code,
                m.mineral_na::text AS mineral_na,
                m.district::text AS district,
                m.taluka::text AS taluka,
                'present'::text AS lease_status,
                ST_Distance(
                    ST_Transform(
                        m.geom,
                        4326
                    )::geography,
                    p.geom::geography
                ) / 1000.0
                    AS distance_km
            FROM
                mining.mining_lease m,
                input_point p
            WHERE
                m.geom IS NOT NULL

            UNION ALL

            SELECT
                m.mine_name::text AS mine_name,
                m.mine_code::text AS mine_code,
                m.mineral_na::text AS mineral_na,
                m.district::text AS district,
                m.taluka::text AS taluka,
                'expired'::text AS lease_status,
                ST_Distance(
                    ST_Transform(
                        m.geom,
                        4326
                    )::geography,
                    p.geom::geography
                ) / 1000.0
                    AS distance_km
            FROM
                mining.expired_mining_lease m,
                input_point p
            WHERE
                m.geom IS NOT NULL

        ) AS leases

        ORDER BY
            leases.distance_km

        LIMIT 1
    ),


    -- ========================================================
    -- NEAREST ROAD
    -- ========================================================

    nearest_road AS (

        SELECT

            r.web_id,

            r.name,

            r.ref,

            r.fclass,

            ST_Distance(

                ST_Transform(
                    r.geom,
                    4326
                )::geography,

                p.geom::geography

            ) / 1000.0
                AS distance_km

        FROM

            transport.road_network_web r,

            input_point p

        WHERE

            r.geom IS NOT NULL

        ORDER BY

            ST_Distance(

                ST_Transform(
                    r.geom,
                    4326
                )::geography,

                p.geom::geography
            )

        LIMIT 1
    ),


        -- ========================================================
    -- NEAREST RAILWAY
    -- ========================================================

    nearest_railway AS (

        SELECT

            r.id,

            r.name,

            r.fclass,

            ST_Distance(

                ST_Transform(
                    r.geom,
                    4326
                )::geography,

                p.geom::geography

            ) / 1000.0
                AS distance_km

        FROM

            transport.railways_clip r,

            input_point p

        WHERE

            r.geom IS NOT NULL

        ORDER BY

            ST_Distance(

                ST_Transform(
                    r.geom,
                    4326
                )::geography,

                p.geom::geography
            )

        LIMIT 1
    ),


    -- ========================================================
    -- NEAREST DRAINAGE
    -- ========================================================

    nearest_drainage AS (

        SELECT

            d.id,

            d.riv_ord,

            d.length_km,

            ST_Distance(

                ST_Transform(
                    d.geom,
                    4326
                )::geography,

                p.geom::geography

            ) / 1000.0
                AS distance_km

        FROM

            environment.drainage_network d,

            input_point p

        WHERE

            d.geom IS NOT NULL

        ORDER BY

            ST_Distance(

                ST_Transform(
                    d.geom,
                    4326
                )::geography,

                p.geom::geography
            )

        LIMIT 1
    )


    -- ========================================================
    -- FINAL RESULT
    -- ========================================================

    SELECT


        -- ----------------------------------------------------
        -- ADMINISTRATIVE
        -- ----------------------------------------------------

        (
            SELECT taluk_name
            FROM taluk_context
        ) AS taluk_name,


        (
            SELECT district_name
            FROM taluk_context
        ) AS district_name,



        -- ----------------------------------------------------
        -- WATERSHED
        -- ----------------------------------------------------

        (
            SELECT hybas_id
            FROM watershed_context
        ) AS watershed_hybas_id,


        (
            SELECT pfaf_id
            FROM watershed_context
        ) AS watershed_pfaf_id,


        (
            SELECT hydrological_order
            FROM watershed_context
        ) AS watershed_order,


        (
            SELECT sub_area
            FROM watershed_context
        ) AS watershed_area,



        -- ----------------------------------------------------
        -- MINING
        -- ----------------------------------------------------

        (
            SELECT mine_name
            FROM nearest_mine
        ) AS mine_name,


        (
            SELECT mine_code
            FROM nearest_mine
        ) AS mine_code,


        (
            SELECT mineral_na
            FROM nearest_mine
        ) AS mine_mineral,


        (
            SELECT lease_status
            FROM nearest_mine
        ) AS mine_lease_status,


        (
            SELECT ROUND(
                distance_km::numeric,
                2
            )
            FROM nearest_mine
        ) AS mine_distance_km,



        -- ----------------------------------------------------
        -- ROAD
        -- ----------------------------------------------------

        (
            SELECT

                COALESCE(
                    NULLIF(ref, ''),
                    NULLIF(name, ''),
                    'Road Segment'
                )

            FROM nearest_road

        ) AS road_name,


        (
            SELECT fclass
            FROM nearest_road
        ) AS road_class,


        (
            SELECT ROUND(
                distance_km::numeric,
                2
            )
            FROM nearest_road
        ) AS road_distance_km,



        -- ----------------------------------------------------
        -- RAILWAY
        -- ----------------------------------------------------

        (
            SELECT

                COALESCE(
                    NULLIF(name, ''),
                    'Railway Network'
                )

            FROM nearest_railway

        ) AS railway_name,


        (
            SELECT ROUND(
                distance_km::numeric,
                2
            )
            FROM nearest_railway
        ) AS railway_distance_km,

                (
            SELECT ROUND(
                distance_km::numeric,
                3
            )
            FROM nearest_drainage
        ) AS drainage_distance_km,


        (
            SELECT riv_ord
            FROM nearest_drainage
        ) AS drainage_order,


        (
            SELECT ROUND(
                length_km::numeric,
                2
            )
            FROM nearest_drainage
        ) AS drainage_length_km;

    """


    params = {

        "latitude":
            latitude,

        "longitude":
            longitude
    }


    try:

        with get_db_connection() as conn:

            with conn.cursor(
                row_factory=dict_row
            ) as cur:

                cur.execute(
                    sql,
                    params
                )

                row = cur.fetchone()


        if row is None:

            raise HTTPException(
                status_code=404,
                detail="No spatial context found."
            )


        # ====================================================
        # RESPONSE
        # ====================================================

        return {

            "status":
                "ok",


            "location": {

                "latitude":
                    latitude,

                "longitude":
                    longitude
            },


            "administrative": {

                "taluk":
                    row["taluk_name"],

                "district":
                    row["district_name"]
            },


            "watershed": {

                "hybas_id":
                    row["watershed_hybas_id"],

                "pfaf_id":
                    row["watershed_pfaf_id"],

                "order":
                    row["watershed_order"],

                "area":
                    row["watershed_area"]
            },


            "nearest_mine": {

                "name":
                    row["mine_name"],

                "code":
                    row["mine_code"],

                "mineral":
                    row["mine_mineral"],

                "lease_status":
                    row["mine_lease_status"],

                "distance_km":
                    (
                        float(
                            row["mine_distance_km"]
                        )
                        if row["mine_distance_km"] is not None
                        else None
                    )
            },


            "nearest_road": {

                "name":
                    row["road_name"],

                "class":
                    row["road_class"],

                "distance_km":
                    (
                        float(
                            row["road_distance_km"]
                        )
                        if row["road_distance_km"] is not None
                        else None
                    )
            },


                        "nearest_railway": {

                "name":
                    row["railway_name"],

                "distance_km":
                    (
                        float(
                            row["railway_distance_km"]
                        )
                        if row["railway_distance_km"] is not None
                        else None
                    )
            },


            "nearest_drainage": {

                "distance_km":
                    (
                        float(
                            row["drainage_distance_km"]
                        )
                        if row["drainage_distance_km"] is not None
                        else None
                    ),

                "order":
                    row["drainage_order"],

                "segment_length_km":
                    (
                        float(
                            row["drainage_length_km"]
                        )
                        if row["drainage_length_km"] is not None
                        else None
                    )
            }
        }


    except HTTPException:

        raise


    except Exception as exc:

        raise HTTPException(

            status_code=500,

            detail=(
                "Unable to calculate spatial context: "
                f"{str(exc)}"
            )

        ) from exc