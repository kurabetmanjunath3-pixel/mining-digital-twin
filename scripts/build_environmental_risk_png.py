"""Draw the regional environmental risk raster (MDK-016) as a map image for the twin.

Usage: python build_environmental_risk_png.py Environmental_map.tif study_area.geojson out.png
The study area must be polygons in EPSG:4326. Classes are the natural breaks of
the map report. Prints the corner coordinates that MapView.jsx needs.
"""
import json
import sys

import numpy as np
import rasterio
from PIL import Image
from rasterio.enums import Resampling
from rasterio.features import geometry_mask
from rasterio.transform import array_bounds, from_origin
from rasterio.warp import reproject, transform_bounds, transform_geom

BREAKS = [186.167, 216.687, 241.393, 266.827]
COLORS = ["#1a9641", "#a6d96a", "#f3ec9a", "#fdae61", "#d7191c"]
RES = 60  # metres in web mercator

raster, area, out = sys.argv[1:4]

with rasterio.open(raster) as src:
    score = src.read(1).astype("float32")
    # Real scores run from 146 to 332; the rest is background.
    score[(score < 140) | (score > 340)] = np.nan
    classes = np.where(np.isfinite(score), np.digitize(score, BREAKS) + 1, 0)
    west, south, east, north = transform_bounds(src.crs, "EPSG:3857", *src.bounds)
    shape = (int((north - south) / RES) + 1, int((east - west) / RES) + 1)
    grid = from_origin(west, north, RES, RES)
    image = np.zeros(shape, "uint8")
    reproject(
        classes.astype("uint8"), image,
        src_transform=src.transform, src_crs=src.crs,
        dst_transform=grid, dst_crs="EPSG:3857",
        resampling=Resampling.nearest,
    )

with open(area, encoding="utf-8") as file:
    shapes = [
        transform_geom("EPSG:4326", "EPSG:3857", feature["geometry"])
        for feature in json.load(file)["features"]
    ]
image[geometry_mask(shapes, shape, grid)] = 0

picture = Image.fromarray(image, "P")
picture.putpalette(
    [0, 0, 0] + [int(c[i:i + 2], 16) for c in COLORS for i in (1, 3, 5)]
)
picture.save(out, transparency=0, optimize=True)

w, s, e, n = transform_bounds("EPSG:3857", "EPSG:4326", *array_bounds(*shape, grid))
print("corners", [[w, n], [e, n], [e, s], [w, s]])
inside = image > 0
print("share %", [round(100 * (image == k).sum() / inside.sum(), 1) for k in range(1, 6)])
