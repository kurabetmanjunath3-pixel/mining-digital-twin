import os
import re
import math
import psycopg2

from osgeo import gdal, osr
from qgis.PyQt.QtWidgets import QInputDialog, QLineEdit


# ============================================================
# MINING DIGITAL TWIN - RASTER CATALOG BUILDER
# ============================================================

# Root folder containing all COG raster folders
COG_ROOT = r"D:\AGSRT Project\mining-digital-twin\Data\COG"


# ============================================================
# DATABASE SETTINGS
# ============================================================

DB_HOST = "localhost"
DB_PORT = 5432
DB_NAME = "minetwin"
DB_USER = "postgres"

# Ask for password when script starts.
# This is safer than saving your PostgreSQL password in the script.
DB_PASSWORD, ok = QInputDialog.getText(
    None,
    "PostgreSQL Password",
    "Enter PostgreSQL password:",
    QLineEdit.EchoMode.Password
)

if not ok:
    raise RuntimeError("Password entry cancelled.")


# ============================================================
# FOLDER CONFIGURATION
# ============================================================
#
# folder_name:
# (
#     database category,
#     default raster type,
#     default style type
# )
#
# Valid raster_type values:
# continuous
# categorical
# terrain
# ============================================================

FOLDER_CONFIG = {

    "air_pollution": (
        "air_pollution",
        "continuous",
        "continuous"
    ),

    "bare_soil_index": (
        "bare_soil",
        "continuous",
        "continuous"
    ),

    "elevation": (
        "terrain",
        "terrain",
        "terrain"
    ),

    "lst": (
        "temperature",
        "continuous",
        "continuous"
    ),

    "lulc": (
        "land_cover",
        "categorical",
        "categorical"
    ),

    "ndvi": (
        "vegetation",
        "continuous",
        "continuous"
    ),

    "settlement": (
        "settlement",
        "categorical",
        "categorical"
    ),

    "soil_erosion": (
        "soil_erosion",
        "categorical",
        "categorical"
    ),

    "vegetation_loss": (
        "vegetation_change",
        "categorical",
        "categorical"
    ),

    "water_env": (
        "water_environment",
        "continuous",
        "continuous"
    )
}


# ============================================================
# FILE-SPECIFIC OVERRIDES
# ============================================================
#
# Some folders contain different kinds of raster products.
#
# Example:
# APSI = continuous index
# Air_pollution = final classified air pollution layer
#
# These rules override the folder default.
# ============================================================

FILE_OVERRIDES = {

    "air_pollution": {
        "category": "air_pollution",
        "raster_type": "categorical",
        "style_type": "categorical"
    },

    "apsi": {
        "category": "air_pollution",
        "raster_type": "continuous",
        "style_type": "continuous"
    },

    "waterbody_shrinkage_2025": {
        "category": "water_environment",
        "raster_type": "categorical",
        "style_type": "categorical"
    },

    "vijayanagara_ballari_soil": {
        "category": "soil",
        "raster_type": "categorical",
        "style_type": "categorical"
    },

    "vijayanagara_ballari_soil_erosion": {
        "category": "soil_erosion",
        "raster_type": "categorical",
        "style_type": "categorical"
    }
}


# ============================================================
# SIDECAR FILES TO IGNORE
# ============================================================

SKIP_SUFFIXES = (
    ".aux",
    ".aux.xml",
    ".xml",
    ".ovr",
    ".dbf",
    ".cpg",
    ".prj",
    ".tfw",
    ".qml",
    ".sld",
    ".vat.dbf",
    ".vat.cpg",
    ".json"
)


# ============================================================
# GENERAL HELPER FUNCTIONS
# ============================================================

def normalize_name(value):
    """
    Convert filenames/folders into safe lowercase database keys.
    """

    value = value.strip().lower()

    value = re.sub(
        r"[^a-z0-9]+",
        "_",
        value
    )

    return value.strip("_")


def clean_raster_name(filename):
    """
    Remove .tif or .tiff if present.
    Extensionless rasters remain unchanged.
    """

    lower = filename.lower()

    if lower.endswith(".tiff"):
        return filename[:-5]

    if lower.endswith(".tif"):
        return filename[:-4]

    return filename


def make_title(filename):
    """
    Convert filename into a clean display title.
    """

    stem = clean_raster_name(filename)

    title = stem.replace("_", " ")
    title = title.replace("-", " ")

    special_words = {
        "ndvi": "NDVI",
        "lst": "LST",
        "lulc": "LULC",
        "dem": "DEM",
        "bsi": "BSI",
        "apsi": "APSI"
    }

    words = []

    for word in title.split():

        key = word.lower()

        if key in special_words:
            words.append(special_words[key])
        else:
            words.append(word.capitalize())

    return " ".join(words)


# ============================================================
# YEAR DETECTION
# ============================================================

def detect_years(filename):
    """
    Detect years even when filenames contain underscores.

    Examples:

    NDVI_2000
        -> 2000, 2000

    LST_Change_2000_2025
        -> 2000, 2025

    Vegetation_loss_2000_2025
        -> 2000, 2025
    """

    years = re.findall(
        r"(?<!\d)((?:19|20)\d{2})(?!\d)",
        filename
    )

    years = [
        int(year)
        for year in years
    ]

    if not years:
        return None, None

    if len(years) == 1:
        return years[0], years[0]

    return min(years), max(years)


# ============================================================
# CRS
# ============================================================

def identify_epsg(dataset):

    projection = dataset.GetProjection()

    if not projection:
        return None, None

    srs = osr.SpatialReference()

    srs.ImportFromWkt(
        projection
    )

    try:

        srs.AutoIdentifyEPSG()

    except Exception:

        pass

    code = srs.GetAuthorityCode(None)

    if code:

        return int(code), srs

    return None, srs


# ============================================================
# RASTER BOUNDARY
# ============================================================

def get_raster_corners(dataset):

    transform = dataset.GetGeoTransform()

    width = dataset.RasterXSize
    height = dataset.RasterYSize

    def pixel_to_map(pixel_x, pixel_y):

        x = (
            transform[0]
            + pixel_x * transform[1]
            + pixel_y * transform[2]
        )

        y = (
            transform[3]
            + pixel_x * transform[4]
            + pixel_y * transform[5]
        )

        return x, y

    return [

        pixel_to_map(0, 0),

        pixel_to_map(
            width,
            0
        ),

        pixel_to_map(
            width,
            height
        ),

        pixel_to_map(
            0,
            height
        )
    ]


# ============================================================
# FOOTPRINT -> EPSG:4326
# ============================================================

def create_footprint(dataset, source_srs):

    if source_srs is None:
        return None

    target_srs = osr.SpatialReference()

    target_srs.ImportFromEPSG(
        4326
    )

    # Prevent GDAL 3 axis-order problems
    source_srs.SetAxisMappingStrategy(
        osr.OAMS_TRADITIONAL_GIS_ORDER
    )

    target_srs.SetAxisMappingStrategy(
        osr.OAMS_TRADITIONAL_GIS_ORDER
    )

    coordinate_transform = \
        osr.CoordinateTransformation(
            source_srs,
            target_srs
        )

    transformed_points = []

    for x, y in get_raster_corners(dataset):

        result = coordinate_transform.TransformPoint(
            x,
            y
        )

        longitude = result[0]
        latitude = result[1]

        transformed_points.append(
            (
                longitude,
                latitude
            )
        )

    # Close polygon
    transformed_points.append(
        transformed_points[0]
    )

    coordinate_string = ", ".join(

        f"{longitude} {latitude}"

        for longitude, latitude
        in transformed_points
    )

    return (
        "POLYGON(("
        + coordinate_string
        + "))"
    )


# ============================================================
# MIN / MAX
# ============================================================

def get_min_max(band):

    minimum = band.GetMinimum()
    maximum = band.GetMaximum()

    if (
        minimum is None
        or maximum is None
    ):

        try:

            minimum, maximum = \
                band.ComputeRasterMinMax(
                    False
                )

        except Exception:

            minimum = None
            maximum = None

    return minimum, maximum


# ============================================================
# SAFE NUMBERS
# ============================================================

def clean_number(value):

    if value is None:
        return None

    try:

        value = float(value)

        if math.isnan(value):
            return None

        if math.isinf(value):
            return None

        return value

    except Exception:

        return None


# ============================================================
# DETECT PRODUCT TYPE
# ============================================================

def get_product_config(
    relative_path,
    filename
):

    relative_path_clean = \
        relative_path.replace(
            "\\",
            "/"
        )

    folder_name = \
        relative_path_clean.split(
            "/"
        )[0]

    folder_key = normalize_name(
        folder_name
    )

    category, raster_type, style_type = \
        FOLDER_CONFIG.get(
            folder_key,
            (
                folder_key,
                "continuous",
                "continuous"
            )
        )

    filename_key = normalize_name(
        clean_raster_name(
            filename
        )
    )

    # File-specific rule
    if filename_key in FILE_OVERRIDES:

        override = \
            FILE_OVERRIDES[
                filename_key
            ]

        category = override[
            "category"
        ]

        raster_type = override[
            "raster_type"
        ]

        style_type = override[
            "style_type"
        ]

    return (
        category,
        raster_type,
        style_type
    )


# ============================================================
# DETECT SIDECAR FILES
# ============================================================

def should_skip_file(filename):

    lower = filename.lower()

    for suffix in SKIP_SUFFIXES:

        if lower.endswith(
            suffix
        ):
            return True

    return False


# ============================================================
# FIND ALL REAL RASTERS
# ============================================================

def find_rasters(root_folder):

    """
    GDAL is used to identify rasters.

    This allows the script to detect BOTH:

    NDVI_2000.tif

    and

    NDVI_2000

    when the COG has no filename extension.
    """

    found = {}

    print()
    print(
        "Scanning raster directory..."
    )

    for root, directories, files \
            in os.walk(root_folder):

        for filename in files:

            if should_skip_file(
                filename
            ):
                continue

            full_path = os.path.join(
                root,
                filename
            )

            try:

                dataset = gdal.Open(
                    full_path,
                    gdal.GA_ReadOnly
                )

            except Exception:

                dataset = None

            if dataset is None:
                continue

            relative_path = os.path.relpath(
                full_path,
                root_folder
            )

            base_name = \
                clean_raster_name(
                    filename
                )

            relative_directory = \
                os.path.dirname(
                    relative_path
                )

            logical_key = normalize_name(

                relative_directory
                + "_"
                + base_name
            )

            # Prefer .tif/.tiff when both
            # extensionless and .tif versions exist.

            lower = filename.lower()

            if lower.endswith(
                (".tif", ".tiff")
            ):

                priority = 2

            else:

                priority = 1

            if logical_key not in found:

                found[logical_key] = (
                    priority,
                    full_path,
                    relative_path
                )

            else:

                old_priority = \
                    found[
                        logical_key
                    ][0]

                if priority > old_priority:

                    found[logical_key] = (
                        priority,
                        full_path,
                        relative_path
                    )

            dataset = None

    return [

        (
            logical_key,
            details[1],
            details[2]
        )

        for logical_key, details
        in found.items()
    ]


# ============================================================
# DATABASE CONNECTION
# ============================================================

print()
print(
    "========================================"
)

print(
    "MINING DIGITAL TWIN"
)

print(
    "RASTER CATALOG BUILDER"
)

print(
    "========================================"
)

print()

print(
    "Connecting to PostgreSQL..."
)

connection = psycopg2.connect(

    host=DB_HOST,
    port=DB_PORT,
    dbname=DB_NAME,
    user=DB_USER,
    password=DB_PASSWORD
)

cursor = connection.cursor()

print(
    "Connected successfully to minetwin."
)


# ============================================================
# FIND COG RASTERS
# ============================================================

rasters = find_rasters(
    COG_ROOT
)

print()
print(
    "Raster datasets detected:",
    len(rasters)
)

print()


# ============================================================
# PROCESS EACH RASTER
# ============================================================

processed = 0
failed = 0
warnings = 0


for (
    layer_key,
    full_path,
    relative_path
) in sorted(rasters):

    filename = os.path.basename(
        full_path
    )

    print()
    print(
        "----------------------------------------"
    )

    print(
        "Processing:",
        relative_path
    )

    try:

        dataset = gdal.Open(
            full_path,
            gdal.GA_ReadOnly
        )

        if dataset is None:

            raise RuntimeError(
                "GDAL could not open raster."
            )


        # ====================================================
        # TITLE / CATEGORY
        # ====================================================

        title = make_title(
            filename
        )

        (
            category,
            raster_type,
            style_type
        ) = get_product_config(
            relative_path,
            filename
        )


        # ====================================================
        # YEAR
        # ====================================================

        year_start, year_end = \
            detect_years(
                filename
            )


        # ====================================================
        # DIMENSIONS
        # ====================================================

        width = dataset.RasterXSize
        height = dataset.RasterYSize
        band_count = dataset.RasterCount


        # ====================================================
        # PIXEL RESOLUTION
        # ====================================================

        geo_transform = \
            dataset.GetGeoTransform()

        resolution_x = abs(
            geo_transform[1]
        )

        resolution_y = abs(
            geo_transform[5]
        )


        # ====================================================
        # CRS
        # ====================================================

        epsg, source_srs = \
            identify_epsg(
                dataset
            )


        # ====================================================
        # BAND 1 INFORMATION
        # ====================================================

        band = dataset.GetRasterBand(
            1
        )

        data_type = \
            gdal.GetDataTypeName(
                band.DataType
            )

        nodata = clean_number(
            band.GetNoDataValue()
        )

        minimum, maximum = \
            get_min_max(
                band
            )

        minimum = clean_number(
            minimum
        )

        maximum = clean_number(
            maximum
        )


        # ====================================================
        # FOOTPRINT
        # ====================================================

        footprint = \
            create_footprint(
                dataset,
                source_srs
            )


        # ====================================================
        # CHECK COG STRUCTURE
        # ====================================================

        image_structure = \
            dataset.GetMetadata(
                "IMAGE_STRUCTURE"
            )

        cog_layout = \
            image_structure.get(
                "LAYOUT"
            )

        if cog_layout == "COG":

            cog_status = "COG verified"

        else:

            cog_status = (
                "COG flag not reported by GDAL"
            )

            warnings += 1


        # ====================================================
        # PORTABLE STORAGE PATH
        # ====================================================

        storage_path = (
            "cog/"
            + relative_path.replace(
                "\\",
                "/"
            )
        )


        # ====================================================
        # DESCRIPTION
        # ====================================================

        description = (
            f"Mining Digital Twin raster. "
            f"Source file: {relative_path}. "
            f"{cog_status}."
        )


        # ====================================================
        # INSERT / UPDATE DATABASE
        # ====================================================

        sql = """

        INSERT INTO catalog.raster_catalog
        (
            layer_key,
            title,
            category,

            year_start,
            year_end,

            raster_type,

            band_count,
            data_type,

            storage_path,

            crs_epsg,

            width_px,
            height_px,

            resolution_x,
            resolution_y,

            nodata_value,

            min_value,
            max_value,

            style_type,

            footprint,

            description,

            is_active,

            updated_at
        )

        VALUES
        (
            %s,
            %s,
            %s,

            %s,
            %s,

            %s,

            %s,
            %s,

            %s,

            %s,

            %s,
            %s,

            %s,
            %s,

            %s,

            %s,
            %s,

            %s,

            ST_GeomFromText(
                %s,
                4326
            ),

            %s,

            TRUE,

            NOW()
        )

        ON CONFLICT (layer_key)

        DO UPDATE SET

            title =
                EXCLUDED.title,

            category =
                EXCLUDED.category,

            year_start =
                EXCLUDED.year_start,

            year_end =
                EXCLUDED.year_end,

            raster_type =
                EXCLUDED.raster_type,

            band_count =
                EXCLUDED.band_count,

            data_type =
                EXCLUDED.data_type,

            storage_path =
                EXCLUDED.storage_path,

            crs_epsg =
                EXCLUDED.crs_epsg,

            width_px =
                EXCLUDED.width_px,

            height_px =
                EXCLUDED.height_px,

            resolution_x =
                EXCLUDED.resolution_x,

            resolution_y =
                EXCLUDED.resolution_y,

            nodata_value =
                EXCLUDED.nodata_value,

            min_value =
                EXCLUDED.min_value,

            max_value =
                EXCLUDED.max_value,

            style_type =
                EXCLUDED.style_type,

            footprint =
                EXCLUDED.footprint,

            description =
                EXCLUDED.description,

            is_active =
                TRUE,

            updated_at =
                NOW();

        """


        cursor.execute(
            sql,
            (
                layer_key,
                title,
                category,

                year_start,
                year_end,

                raster_type,

                band_count,
                data_type,

                storage_path,

                epsg,

                width,
                height,

                resolution_x,
                resolution_y,

                nodata,

                minimum,
                maximum,

                style_type,

                footprint,

                description
            )
        )


        # Commit each raster independently.
        # If one raster fails, previous records are safe.

        connection.commit()


        processed += 1


        # ====================================================
        # CONSOLE REPORT
        # ====================================================

        print(
            "Layer key:",
            layer_key
        )

        print(
            "Title:",
            title
        )

        print(
            "Category:",
            category
        )

        print(
            "Raster type:",
            raster_type
        )

        print(
            "Years:",
            year_start,
            "-",
            year_end
        )

        print(
            "EPSG:",
            epsg
        )

        print(
            "Dimensions:",
            width,
            "x",
            height
        )

        print(
            "Bands:",
            band_count
        )

        print(
            "Data type:",
            data_type
        )

        print(
            "Resolution:",
            resolution_x,
            "x",
            resolution_y
        )

        print(
            "Range:",
            minimum,
            "to",
            maximum
        )

        print(
            "NoData:",
            nodata
        )

        print(
            "COG:",
            cog_status
        )

        print(
            "STATUS: SUCCESS"
        )


        dataset = None


    except Exception as error:

        connection.rollback()

        failed += 1

        print()
        print(
            "STATUS: FAILED"
        )

        print(
            "Raster:",
            relative_path
        )

        print(
            "Error:",
            error
        )


# ============================================================
# CLOSE DATABASE
# ============================================================

cursor.close()
connection.close()


# ============================================================
# FINAL REPORT
# ============================================================

print()
print()
print(
    "========================================"
)

print(
    "RASTER CATALOG COMPLETE"
)

print(
    "========================================"
)

print(
    "Detected :",
    len(rasters)
)

print(
    "Processed:",
    processed
)

print(
    "Failed   :",
    failed
)

print(
    "Warnings :",
    warnings
)

print(
    "========================================"
)