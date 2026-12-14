import os
import sys
from pathlib import Path

import pytest

# A PostGIS or QGIS installation on Windows sets these to its own PROJ data,
# which rasterio cannot read. Clear them before rasterio is imported.
for name in ("PROJ_LIB", "PROJ_DATA", "GDAL_DATA"):
    os.environ.pop(name, None)

# Seconds to wait before deciding there is no database
os.environ.setdefault("PGCONNECT_TIMEOUT", "5")

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import main  # noqa: E402


@pytest.fixture(scope="session")
def client():
    from fastapi.testclient import TestClient

    return TestClient(main.app)


@pytest.fixture(scope="session")
def database():
    """Skips the test when the project database cannot be reached."""
    try:
        with main.get_db_connection() as connection:
            connection.execute("SELECT 1 FROM mining.mining_lease LIMIT 1")
    except main.psycopg.Error:
        pytest.skip("project database not available")


@pytest.fixture(scope="session")
def rasters():
    """Skips the test when the map images (Data/COG) are not here."""
    folder = main.BASE_DIR / "Data" / "COG" / "ndvi"
    if main.resolve_raster_path(folder / "NDVI_2000") is None:
        pytest.skip("Data/COG not available")
