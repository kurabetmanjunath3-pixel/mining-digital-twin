import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

import { measureMapPadding } from "./mapPadding";

// Ballari and Vijayanagara districts: [west, south], [east, north]
const STUDY_AREA_BOUNDS = [
  [75.66, 14.5],
  [77.18, 15.85]
];

const TITILER_BASE_URL =
  import.meta.env.VITE_TITILER_BASE_URL || "http://127.0.0.1:8000";

const PG_TILESERV_BASE_URL =
  import.meta.env.VITE_PG_TILESERV_BASE_URL || "http://127.0.0.1:7800";

// Folder that holds the COG rasters, as TiTiler sees it on disk.
// Windows dev: D:/AGSRT Project/mining-digital-twin/Data/COG
// AWS:         /home/ubuntu/mining-digital-twin/Data/COG
const RASTER_ROOT = (
  import.meta.env.VITE_RASTER_ROOT ||
  "D:/AGSRT Project/mining-digital-twin/Data/COG"
).replace(/[\\/]+$/, "");

// ======================================================
// LULC CONFIGURATION
// Exact class values from the VAT tables
//
// Browsers keep tiles for an hour. When a raster is replaced
// under the same file name, change its `version` so that the
// tile URL changes and visitors get the new map at once.
// ======================================================

const LULC_CONFIG = {
  // ====================================================
  // 2010
  // ====================================================

  2010: {
    file:
      `${RASTER_ROOT}/lulc/Land_Use_Land_Cover_2010.tif`,

    bounds: [
      75.66272225768908,
      14.506876452867756,
      77.17621482014039,
      15.836169295110635
    ],

    classes: {
      0: {
        name: "WaterBody",
        color: "#2A1FC4"
      },

      1: {
        name: "BuiltUp",
        color: "#FF2A1A"
      },

      2: {
        name: "Barren",
        color: "#CC9368"
      },

      3: {
        name: "Forest",
        color: "#236313"
      },

      4: {
        name: "Mining",
        color: "#5D3604"
      },

      5: {
        name: "Agriculture",
        color: "#F6E58D"
      }
    }
  },

  // ====================================================
  // 2015
  // ====================================================

  2015: {
    file:
      `${RASTER_ROOT}/lulc/Land_Use_Land_Cover_2015.tif`,

    version: "dw20261229",

    bounds: [
      75.66258595996817,
      14.506750592439943,
      77.17641825815905,
      15.83637704640288
    ],

    classes: {
      0: {
        name: "WaterBody",
        color: "#2A1FC4"
      },

      1: {
        name: "BuiltUp",
        color: "#FF2A1A"
      },

      2: {
        name: "Barren / scrub",
        color: "#CC9368"
      },

      3: {
        name: "Forest",
        color: "#236313"
      },

      4: {
        name: "Mining",
        color: "#5D3604"
      },

      5: {
        name: "Agriculture",
        color: "#F6E58D"
      }
    }
  },

  // ====================================================
  // 2020
  // Numeric class meanings changed
  // ====================================================

  2020: {
    file:
      `${RASTER_ROOT}/lulc/Land_Use_Land_Cover_2020.tif`,

    version: "dw20261229",

    bounds: [
      75.66258595996817,
      14.506750592439943,
      77.17641825815905,
      15.83637704640288
    ],

    classes: {
      0: {
        name: "Water Body",
        color: "#2A1FC4"
      },

      1: {
        name: "Agriculture",
        color: "#F6E58D"
      },

      2: {
        name: "Barren / scrub",
        color: "#CC9368"
      },

      3: {
        name: "Built Up",
        color: "#FF2A1A"
      },

      4: {
        name: "Forest",
        color: "#236313"
      },

      5: {
        name: "Mining",
        color: "#5D3604"
      }
    }
  },

  // ====================================================
  // 2025
  // Value 4 does not exist
  // Mining = value 6
  // ====================================================

  2025: {
    file:
      `${RASTER_ROOT}/lulc/Land_Use_Land_Cover_2025.tif`,

    version: "dw20261229",

    bounds: [
      75.66258595996817,
      14.506750592439943,
      77.17641825815905,
      15.83637704640288
    ],

    classes: {
      0: {
        name: "Water Body",
        color: "#2A1FC4"
      },

      1: {
        name: "Barren / scrub",
        color: "#CC9368"
      },

      2: {
        name: "Built Up",
        color: "#FF2A1A"
      },

      3: {
        name: "Forest",
        color: "#236313"
      },

      5: {
        name: "Agriculture",
        color: "#F6E58D"
      },

      6: {
        name: "Mining",
        color: "#5D3604"
      }
    }
  }
};

// ======================================================
// NDVI CONFIGURATION
// Classified NDVI: same classes for all years
// ======================================================

const NDVI_FILES = {
  2000:
    `${RASTER_ROOT}/ndvi/NDVI_2000`,

  2005:
    `${RASTER_ROOT}/ndvi/NDVI_2005`,

  2010:
    `${RASTER_ROOT}/ndvi/NDVI_2010`,

  2015:
    `${RASTER_ROOT}/ndvi/NDVI_2015`,

  2020:
    `${RASTER_ROOT}/ndvi/NDVI_2020`,

  2025:
    `${RASTER_ROOT}/ndvi/NDVI_2025`
};

const NDVI_BOUNDS = [
  75.65942379545078,
  14.50530209783262,
  77.18332944688918,
  15.837518983285472
];

const NDVI_CLASSES = {
  1: {
    name: "Very Low Vegetation",
    color: "#A50026"
  },

  2: {
    name: "Low Vegetation",
    color: "#F46D43"
  },

  3: {
    name: "Moderate Vegetation",
    color: "#FEE08B"
  },

  4: {
    name: "High Vegetation",
    color: "#66BD63"
  },

  5: {
    name: "Very High Vegetation",
    color: "#006837"
  }
};

// ======================================================
// LST CONFIGURATION
// ======================================================

const LST_FILES = {
  2000:
    `${RASTER_ROOT}/lst/LST_2000`,

  2005:
    `${RASTER_ROOT}/lst/LST_2005`,

  2010:
    `${RASTER_ROOT}/lst/LST_2010`,

  2015:
    `${RASTER_ROOT}/lst/LST_2015`,

  2020:
    `${RASTER_ROOT}/lst/LST_2020`,

  2025:
    `${RASTER_ROOT}/lst/LST_2025`
};

const LST_BOUNDS = [
  75.6635692454043,
  14.50527655573474,
  77.16950498770227,
  15.837657785140813
];

const LST_MIN = 14;
const LST_MAX = 85;


const WATER_ENV_RASTERS = {
  drainageDensity:
    `${RASTER_ROOT}/water_env/Drainage_Density`,
  turbidity:
    `${RASTER_ROOT}/water_env/Turbidity_Index_2025`,
  waterShrinkage:
    `${RASTER_ROOT}/water_env/Wateebody_Shrinkage_2025`,
};

const DRAINAGE_DENSITY_COLORMAP = {
  1: "#d7efff",
  2: "#a9d6f5",
  3: "#73b3d8",
  4: "#3f8fc5",
  5: "#145b8a",
};

const TURBIDITY_COLORMAP = {
  1: "#fff7bc",
  2: "#fee391",
  3: "#fec44f",
  4: "#fe9929",
  5: "#d95f0e",
};

const WATER_SHRINKAGE_COLORMAP = {
  3: "#9ec9e100",
  5: "#08519c",
};

// ======================================================
// WATER ENVIRONMENT BOUNDS
// ======================================================

const DRAINAGE_DENSITY_BOUNDS = [
  75.65902831969325,
  14.504424517832387,
  77.17846373122147,
  15.83814323089362
];

const WATER_ENV_BOUNDS = [
  75.65942379545078,
  14.50530209783262,
  77.18332944688918,
  15.837518983285472
];

// ======================================================
// AIR ENVIRONMENT CONFIGURATION
// ======================================================

const AIR_POLLUTION_PATH =
  `${RASTER_ROOT}/air_pollution/Air_pollution.tif`;

const APSI_PATH =
  `${RASTER_ROOT}/air_pollution/APSI.tif`;

const AIR_POLLUTION_BOUNDS = [
  75.65853286659033,
  14.488724143212071,
  77.18832482507719,
  15.85814397830715
];

const APSI_BOUNDS = [
  75.66329975081906,
  14.505096892677914,
  77.16977448228751,
  15.838196774311289
];

const AIR_POLLUTION_COLORMAP = {
  1: "#ffffb2",
  2: "#fecc5c",
  3: "#fd8d3c",
  4: "#f03b20",
  5: "#bd0026"
};

const APSI_COLORMAP = {
  0: "#ffffcc",
  1: "#ffffcc",
  2: "#fed976",
  3: "#fd8d3c",
  4: "#e31a1c",
  5: "#800026"
};

// ======================================================
// ELEVATION CONFIGURATION
// ======================================================

const ELEVATION_PATH =
  `${RASTER_ROOT}/elevation/Elevation_Web.tif`;

const ELEVATION_BOUNDS = [
  75.65930048920562,
  14.505422157954946,
  77.1830237255541,
  15.83765474643073
];

const ELEVATION_MIN = 315;
const ELEVATION_MAX = 1109;

// ======================================================
// SOIL ENVIRONMENT CONFIGURATION
// ======================================================

const SOIL_TYPE_PATH =
  `${RASTER_ROOT}/soil erosion/Vijayanagara_Ballari_Soil`;

const SOIL_EROSION_PATH =
  `${RASTER_ROOT}/soil erosion/Vijayanagara_Ballari_Soil_Erosion`;


const SOIL_TYPE_COLORMAP = {
  0: "#2b83ba07",   // Water Body
  4: "#e6c98b",   // Arenosols
  5: "#c9b27c",   // Calcisols
  6: "#a67c52",   // Cambisols
  11: "#7fcdbb",  // Fluvisols
  12: "#74a9cf",  // Gleysols
  16: "#b07d62",  // Leptosols
  17: "#d95f0e",  // Lixisols
  18: "#8c510a",  // Luvisols
  24: "#dfc27d",  // Regosols
  29: "#5b4636"   // Vertisols
};

const SOIL_EROSION_COLORMAP = {
  1: "#ffffcc",   // Very Low
  2: "#fed976",   // Low
  3: "#feb24c",   // Moderate
  4: "#fd8d3c",   // High
  5: "#e31a1c"    // Very High
};

// MapLibre requires geographic bounds
const SOIL_TYPE_BOUNDS = [
  75.65945178621631,
  14.496095438016782,
  77.18284410769107,
  15.848186187904187
];

const SOIL_EROSION_BOUNDS = [
  75.67949718940281,
  14.516117862502986,
  77.14181212711947,
  15.797449378514507
];

// ======================================================
// BARE SOIL INDEX CONFIGURATION
// ======================================================

const BSI_FILES = {
  2000:
    `${RASTER_ROOT}/bare_soil_index/BSI_2000`,

  2005:
    `${RASTER_ROOT}/bare_soil_index/BSI_2005`,

  2010:
    `${RASTER_ROOT}/bare_soil_index/BSI_2010`,

  2015:
    `${RASTER_ROOT}/bare_soil_index/BSI_2015`,

  2020:
    `${RASTER_ROOT}/bare_soil_index/BSI_2020`,

  2025:
    `${RASTER_ROOT}/bare_soil_index/BSI_2025`
};

// Same footprint as your NDVI rasters
const BSI_BOUNDS = [
  75.65942379545078,
  14.50530209783262,
  77.18332944688918,
  15.837518983285472
];

// NoData/background changes by year
const BSI_NODATA = {
  2000: 0,
  2005: 0,
  2010: 0,
  2015: 0,
  2020: 127,
  2025: 127
};

const BSI_CLASSES = {
  1: {
    name: "Very Low Bare Soil",
    color: "#FFF3D6"
  },

  2: {
    name: "Low Bare Soil",
    color: "#E8C98A"
  },

  3: {
    name: "Moderate Bare Soil",
    color: "#C99752"
  },

  4: {
    name: "High Bare Soil",
    color: "#9A6233"
  },

  5: {
    name: "Very High Bare Soil",
    color: "#5D321B"
  }
};

// ======================================================
// VEGETATION LOSS
// ======================================================

const VEGETATION_PATH =
  `${RASTER_ROOT}/vegetation_loss/Vegetation_loss_2000_2025.tif`;

const VEGETATION_COLORS = {
  1: "#d73027",
  2: "#fc8d59",
  3: "#4575b4",
  4: "#91cf60",
  5: "#1a9850"
};

// ======================================================
// BUILD VEGETATION TILE URL
// ======================================================

function getVegetationTileUrl() {
  return (
    `${TITILER_BASE_URL}/cog/tiles/WebMercatorQuad/{z}/{x}/{y}.png` +
    "?url=" +
    encodeURIComponent(VEGETATION_PATH) +
    "&nodata=0" +
    "&colormap=" +
    encodeURIComponent(
      JSON.stringify(VEGETATION_COLORS)
    )
  );
}

// ======================================================
// BUILD LULC TILE URL
// ======================================================

function getLulcTileUrl(year) {
  const config =
    LULC_CONFIG[Number(year)];

  if (!config) {
    return null;
  }

  const colormap = {};

  Object.entries(
    config.classes
  ).forEach(
    ([value, classInfo]) => {
      colormap[value] =
        classInfo.color;
    }
  );

  return (
    `${TITILER_BASE_URL}/cog/tiles/WebMercatorQuad/{z}/{x}/{y}.png` +
    "?url=" +
    encodeURIComponent(
      config.file
    ) +
    "&nodata=255" +
    "&colormap=" +
    encodeURIComponent(
      JSON.stringify(colormap)
    ) +
    (config.version
      ? `&v=${config.version}`
      : "")
  );
}

// ======================================================
// BUILD NDVI TILE URL
// ======================================================

function getNdviTileUrl(year) {
  const selectedYear =
    Number(year);

  const file =
    NDVI_FILES[selectedYear];

  if (!file) {
    return null;
  }

  const colormap = {};

  Object.entries(
    NDVI_CLASSES
  ).forEach(
    ([value, info]) => {
      colormap[value] =
        info.color;
    }
  );

  return (
    `${TITILER_BASE_URL}/cog/tiles/WebMercatorQuad/{z}/{x}/{y}.png` +
    "?url=" +
    encodeURIComponent(file) +
    "&nodata=0" +
    "&colormap=" +
    encodeURIComponent(
      JSON.stringify(colormap)
    )
  );
}

// ======================================================
// BUILD LST TILE URL
// ======================================================

function getLstTileUrl(year) {
  const selectedYear =
    Number(year);

  const file =
    LST_FILES[selectedYear];

  if (!file) {
    return null;
  }

  return (
    `${TITILER_BASE_URL}/cog/tiles/WebMercatorQuad/{z}/{x}/{y}.png` +
    "?url=" +
    encodeURIComponent(file) +
    "&nodata=0" +
    `&rescale=${LST_MIN},${LST_MAX}` +
    "&colormap_name=turbo"
  );
}


function buildCogTileUrl(path, nodata, colormap) {
  const params = new URLSearchParams();
  params.set("url", path);

  if (nodata !== undefined && nodata !== null) {
    params.set("nodata", String(nodata));
  }

  if (colormap) {
    params.set("colormap", JSON.stringify(colormap));
  }

  return `${TITILER_BASE_URL}/cog/tiles/WebMercatorQuad/{z}/{x}/{y}.png?${params.toString()}`;
}

// ======================================================
// BUILD BSI TILE URL
// ======================================================

function getBsiTileUrl(year) {
  const selectedYear =
    Number(year);

  const file =
    BSI_FILES[selectedYear];

  if (!file) {
    return null;
  }

  const nodata =
    BSI_NODATA[selectedYear];

  const colormap = {};

  Object.entries(
    BSI_CLASSES
  ).forEach(
    ([value, info]) => {
      colormap[value] =
        info.color;
    }
  );

  return (
    `${TITILER_BASE_URL}/cog/tiles/WebMercatorQuad/{z}/{x}/{y}.png` +
    "?url=" +
    encodeURIComponent(file) +
    "&nodata=" +
    nodata +
    "&colormap=" +
    encodeURIComponent(
      JSON.stringify(colormap)
    )
  );
}


// ======================================================
// BUILD MINING EXTENT URL
// ======================================================

// Bump the version when the files in public/mining-extents change, so that
// browsers do not keep showing the old shapes.
const MINING_EXTENT_VERSION = "2026-12-29";

function getMiningExtentUrl(year) {
  // Absolute, because MapLibre loads it in a worker without a page address
  return new URL(
    `/mining-extents/mining_${Number(
      year
    )}.geojson?v=${MINING_EXTENT_VERSION}`,
    window.location.origin
  ).href;
}

// ======================================================
// ENVIRONMENTAL RISK MAP
// ======================================================

// Drawn by scripts/build_environmental_risk_png.py, which prints the corners.
// Bump the version when the image changes.
const ENVIRONMENTAL_RISK_URL =
  "/environmental-risk/environmental_risk.png?v=2026-12-29";

// Top left, top right, bottom right, bottom left
const ENVIRONMENTAL_RISK_CORNERS = [
  [75.66272226, 15.84590108],
  [77.17620385, 15.84590108],
  [77.17620385, 14.49757036],
  [75.66272226, 14.49757036]
];

// ======================================================
// BUILD ELEVATION TILE URL
// ======================================================

function getElevationTileUrl() {
  return (
    `${TITILER_BASE_URL}/cog/tiles/WebMercatorQuad/{z}/{x}/{y}.png` +
    "?url=" +
    encodeURIComponent(ELEVATION_PATH) +
    "&nodata=0" +
    `&rescale=${ELEVATION_MIN},${ELEVATION_MAX}` +
    "&colormap_name=terrain"
  );
}

// ======================================================
// SAFE REMOVE LAYER
// ======================================================

function removeLayerIfExists(
  map,
  layerId
) {
  if (map.getLayer(layerId)) {
    map.removeLayer(layerId);
  }
}

// ======================================================
// SAFE REMOVE SOURCE
// ======================================================

function removeSourceIfExists(
  map,
  sourceId
) {
  if (map.getSource(sourceId)) {
    map.removeSource(sourceId);
  }
}

// ======================================================
// UPDATE BSI YEAR
// ======================================================

function updateBsiYear(
  map,
  year,
  visible
) {
  const selectedYear =
    Number(year);

  console.log(
    "Loading BSI year:",
    selectedYear
  );

  removeLayerIfExists(
    map,
    "bsi-layer"
  );

  removeSourceIfExists(
    map,
    "bsiCurrent"
  );

  const file =
    BSI_FILES[selectedYear];

  if (!file) {
    console.log(
      `No BSI raster available for ${selectedYear}`
    );

    return;
  }

  const tileUrl =
    getBsiTileUrl(
      selectedYear
    );

  console.log(
    "BSI file:",
    file
  );

  map.addSource(
    "bsiCurrent",
    {
      type: "raster",

      tiles: [
        tileUrl
      ],

      tileSize: 256,

      bounds:
        BSI_BOUNDS
    }
  );

  const bsiLayer = {
    id:
      "bsi-layer",

    type:
      "raster",

    source:
      "bsiCurrent",

    layout: {
      visibility:
        visible
          ? "visible"
          : "none"
    },

    paint: {
      "raster-opacity":
        0.8,

      "raster-resampling":
        "nearest"
    }
  };

  // Keep BSI below Vegetation Loss
  if (
    map.getLayer(
      "vegetation-loss"
    )
  ) {
    map.addLayer(
      bsiLayer,
      "vegetation-loss"
    );
  } else {
    map.addLayer(
      bsiLayer
    );
  }
}

// ======================================================
// UPDATE MINING YEAR
// ======================================================

function updateMiningYear(
  map,
  year,
  visible
) {
  const selectedYear =
    Number(year);

  console.log(
    "Loading mining year:",
    selectedYear
  );

  // Remove previous mining layers
  removeLayerIfExists(
    map,
    "mining-outline"
  );

  removeLayerIfExists(
    map,
    "mining-fill"
  );

  // Remove previous mining source
  removeSourceIfExists(
    map,
    "miningCurrent"
  );

  // Add selected mining source
  map.addSource(
    "miningCurrent",
    {
      type: "geojson",

      data:
        getMiningExtentUrl(
          selectedYear
        ),

      // Keep small pits exact when zoomed in
      maxzoom: 16,
      tolerance: 0.2
    }
  );

  const visibility =
    visible
      ? "visible"
      : "none";

  const fillLayer = {
    id: "mining-fill",

    type: "fill",

    source:
      "miningCurrent",

    layout: {
      visibility
    },

    paint: {
      "fill-color":
        "#d946a1",

      "fill-opacity":
        0.32
    }
  };

  const outlineLayer = {
    id:
      "mining-outline",

    type:
      "line",

    source:
      "miningCurrent",

    layout: {
      visibility
    },

    paint: {
      "line-color":
        "#ff4fc3",

      "line-width":
        2
    }
  };

  // Keep administrative boundaries above mining
  const beforeLayer =
    map.getLayer(
      "ballari-district-outline"
    )
      ? "ballari-district-outline"
      : undefined;

  if (beforeLayer) {
    map.addLayer(
      fillLayer,
      beforeLayer
    );

    map.addLayer(
      outlineLayer,
      beforeLayer
    );
  } else {
    map.addLayer(
      fillLayer
    );

    map.addLayer(
      outlineLayer
    );
  }
}

// ======================================================
// UPDATE LULC YEAR
// ======================================================

function updateLulcYear(
  map,
  year,
  visible
) {
  const selectedYear =
    Number(year);

  console.log(
    "Loading LULC year:",
    selectedYear
  );

  // Remove previous LULC
  removeLayerIfExists(
    map,
    "lulc-layer"
  );

  removeSourceIfExists(
    map,
    "lulcCurrent"
  );

  const config =
    LULC_CONFIG[
      selectedYear
    ];

  // No LULC for 2000 / 2005
  if (!config) {
    console.log(
      `No LULC raster available for ${selectedYear}`
    );

    return;
  }

  const tileUrl =
    getLulcTileUrl(
      selectedYear
    );

  console.log(
    "LULC file:",
    config.file
  );

  console.log(
    "LULC classes:",
    config.classes
  );

  // Add selected year source
  map.addSource(
    "lulcCurrent",
    {
      type: "raster",

      tiles: [
        tileUrl
      ],

      tileSize: 256,

      bounds:
        config.bounds
    }
  );

  const lulcLayer = {
    id:
      "lulc-layer",

    type:
      "raster",

    source:
      "lulcCurrent",

    layout: {
      visibility:
        visible
          ? "visible"
          : "none"
    },

    paint: {
      "raster-opacity":
        0.82,

      "raster-resampling":
        "nearest"
    }
  };

  // LULC below Vegetation Loss
  if (
    map.getLayer(
      "vegetation-loss"
    )
  ) {
    map.addLayer(
      lulcLayer,
      "vegetation-loss"
    );
  } else {
    map.addLayer(
      lulcLayer
    );
  }
}

// ======================================================
// UPDATE NDVI YEAR
// ======================================================

function updateNdviYear(
  map,
  year,
  visible
) {
  const selectedYear =
    Number(year);

  console.log(
    "Loading NDVI year:",
    selectedYear
  );

  // Remove previous NDVI layer
  removeLayerIfExists(
    map,
    "ndvi-layer"
  );

  // Remove previous NDVI source
  removeSourceIfExists(
    map,
    "ndviCurrent"
  );

  const file =
    NDVI_FILES[selectedYear];

  if (!file) {
    console.log(
      `No NDVI raster available for ${selectedYear}`
    );

    return;
  }

  const tileUrl =
    getNdviTileUrl(
      selectedYear
    );

  console.log(
    "NDVI file:",
    file
  );

  map.addSource(
    "ndviCurrent",
    {
      type: "raster",

      tiles: [
        tileUrl
      ],

      tileSize: 256,

      bounds:
        NDVI_BOUNDS
    }
  );

  const ndviLayer = {
    id: "ndvi-layer",

    type: "raster",

    source:
      "ndviCurrent",

    layout: {
      visibility:
        visible
          ? "visible"
          : "none"
    },

    paint: {
      "raster-opacity":
        0.78,

      "raster-resampling":
        "nearest"
    }
  };

  // Keep NDVI underneath Vegetation Loss
  if (
    map.getLayer(
      "vegetation-loss"
    )
  ) {
    map.addLayer(
      ndviLayer,
      "vegetation-loss"
    );
  } else {
    map.addLayer(
      ndviLayer
    );
  }
}

// ======================================================
// UPDATE LST YEAR
// ======================================================

function updateLstYear(
  map,
  year,
  visible
) {
  const selectedYear =
    Number(year);

  console.log(
    "Loading LST year:",
    selectedYear
  );

  removeLayerIfExists(
    map,
    "lst-layer"
  );

  removeSourceIfExists(
    map,
    "lstCurrent"
  );

  const file =
    LST_FILES[selectedYear];

  if (!file) {
    console.log(
      `No LST raster available for ${selectedYear}`
    );

    return;
  }

  const tileUrl =
    getLstTileUrl(
      selectedYear
    );

  console.log(
    "LST file:",
    file
  );

  map.addSource(
    "lstCurrent",
    {
      type: "raster",

      tiles: [
        tileUrl
      ],

      tileSize: 256,

      bounds:
        LST_BOUNDS
    }
  );

  const lstLayer = {
    id:
      "lst-layer",

    type:
      "raster",

    source:
      "lstCurrent",

    layout: {
      visibility:
        visible
          ? "visible"
          : "none"
    },

    paint: {
      "raster-opacity":
        0.78,

      "raster-resampling":
        "nearest"
    }
  };

  // Keep LST below Vegetation Loss
  if (
    map.getLayer(
      "vegetation-loss"
    )
  ) {
    map.addLayer(
      lstLayer,
      "vegetation-loss"
    );
  } else {
    map.addLayer(
      lstLayer
    );
  }
}

function addOrUpdateRasterLayer({
  map,
  sourceId,
  layerId,
  tileUrl,
  visible,
  opacity = 0.75,
  bounds,
  beforeId
}) {
  if (!map) return;

  if (map.getLayer(layerId)) {
    map.removeLayer(layerId);
  }

  if (map.getSource(sourceId)) {
    map.removeSource(sourceId);
  }

  map.addSource(sourceId, {
    type: "raster",

    tiles: [
      tileUrl
    ],

    tileSize: 256,

    ...(bounds
      ? { bounds }
      : {})
  });

  const rasterLayer = {
    id: layerId,

    type: "raster",

    source: sourceId,

    layout: {
      visibility:
        visible
          ? "visible"
          : "none"
    },

    paint: {
      "raster-opacity":
        opacity,

      "raster-resampling":
        "nearest"
    }
  };

  if (
    beforeId &&
    map.getLayer(beforeId)
  ) {
    map.addLayer(
      rasterLayer,
      beforeId
    );
  } else {
    map.addLayer(
      rasterLayer
    );
  }
}
// ======================================================
// APPLY HISTORICAL YEAR
// Mining + LULC are changed together
// ======================================================

function applyHistoricalYear(
  map,
  year,
  layers
) {
  const selectedYear =
    Number(year);

  console.log(
    "================================"
  );

  console.log(
    "APPLY HISTORICAL YEAR:",
    selectedYear
  );

  console.log(
    "================================"
  );

  // ====================================================
  // LULC
  // ====================================================

  updateLulcYear(
    map,
    selectedYear,
    layers.lulc
  );

  // ====================================================
  // NDVI
  // ====================================================

  updateNdviYear(
    map,
    selectedYear,
    layers.ndvi
  );

  // ====================================================
  // LST
  // ====================================================

  updateLstYear(
    map,
    selectedYear,
    layers.lst
  );

  // ====================================================
  // BSI
  // ====================================================

  updateBsiYear(
    map,
    selectedYear,
    layers.bsi
  );

  // ====================================================
  // WATER ENVIRONMENT
  // ====================================================

  const showTurbidity =
    layers.turbidity &&
    selectedYear === 2025;

  const showWaterShrinkage =
    layers.waterShrinkage &&
    selectedYear === 2025;

  // --------------------------------------------
  // Drainage Density
  // Available for all timeline years
  // --------------------------------------------

  addOrUpdateRasterLayer({
    map,

    sourceId:
      "drainage-density-source",

    layerId:
      "drainage-density-layer",

    tileUrl:
      buildCogTileUrl(
        WATER_ENV_RASTERS.drainageDensity,
        255,
        DRAINAGE_DENSITY_COLORMAP
      ),

    visible:
      layers.drainageDensity,

    opacity:
      0.72,

    bounds:
      DRAINAGE_DENSITY_BOUNDS,

    beforeId:
      "vegetation-loss"
  });

  // --------------------------------------------
  // Turbidity Index
  // 2025 only
  // --------------------------------------------

  addOrUpdateRasterLayer({
    map,

    sourceId:
      "turbidity-source",

    layerId:
      "turbidity-layer",

    tileUrl:
      buildCogTileUrl(
        WATER_ENV_RASTERS.turbidity,
        0,
        TURBIDITY_COLORMAP
      ),

    visible:
      showTurbidity,

    opacity:
      0.78,

    bounds:
      WATER_ENV_BOUNDS,

    beforeId:
      "vegetation-loss"
  });

  // --------------------------------------------
  // Waterbody Shrinkage
  // 2025 only
  // --------------------------------------------

  addOrUpdateRasterLayer({
    map,

    sourceId:
      "water-shrinkage-source",

    layerId:
      "water-shrinkage-layer",

    tileUrl:
      buildCogTileUrl(
        WATER_ENV_RASTERS.waterShrinkage,
        15,
        WATER_SHRINKAGE_COLORMAP
      ),

    visible:
      showWaterShrinkage,

    opacity:
      0.82,

    bounds:
      WATER_ENV_BOUNDS,

    beforeId:
      "vegetation-loss"
  });

  // ====================================================
  // MINING
  // ====================================================

  updateMiningYear(
    map,
    selectedYear,
    layers.mining
  );
}

// ======================================================
// COMPONENT
// ======================================================

export default function MapView({
  mode,

  baseMapType = "street",

  layers = {
    mining: true,
    vegetationLoss: true,
    districtBoundary: false,
    talukBoundary: false,
    lulc: false,
    ndvi: false,
    lst: false,
    bsi: false,
    drainageDensity: false,
    turbidity: false,
    waterShrinkage: false,
    soilType: false,
    soilErosion: false,
    environmentalRisk: false,
    airPollution: false,
    apsi: false,
    elevation: false,
    geology: false,
    geomorphology: false,
    lineament: false,
    drainage: false,
    expiredMiningLease: false,
    presentMiningLease: false,
    watershed: false,
    roadNetwork: false,
    railwayNetwork: false,
  },

  year = 2025,

  onLulcLegendChange,
  onNdviLegendChange,
  onFeatureSelect,
  selectedFeature,
  selectedSearchResult,
  environmentPoint,
  environmentPickMode,
  onEnvironmentPointSelect,
  hotspotMode,
  hotspotClassification,
  hotspotSeverity,
  hotspotGridData,
  hotspotRasterData,
  hotspotDisplayFilter,

}) {
  const mapContainer =
    useRef(null);

  const mapRef =
    useRef(null);

  const mapReadyRef =
    useRef(false);

  const currentYearRef =
    useRef(
      Number(year)
    );

  const currentLayersRef =
    useRef(layers);

  const environmentPickModeRef =
    useRef(environmentPickMode);

  const onEnvironmentPointSelectRef =
    useRef(onEnvironmentPointSelect);

  // Always keep current values
  currentYearRef.current =
    Number(year);

  currentLayersRef.current =
    layers;

  useEffect(() => {

  environmentPickModeRef.current =
    environmentPickMode;

}, [environmentPickMode]);


useEffect(() => {

  onEnvironmentPointSelectRef.current =
    onEnvironmentPointSelect;

}, [onEnvironmentPointSelect]);

  // ======================================================
  // CREATE MAP ONCE
  // ======================================================

  useEffect(() => {
    if (
      !mapContainer.current
    ) {
      return;
    }

    if (
      mapRef.current
    ) {
      return;
    }

    const vegetationTile =
      getVegetationTileUrl();

    const elevationTile =
      getElevationTileUrl();

    const terrainRgbTile =
      getTerrainRgbTileUrl();

    // ======================================================
// BUILD TERRAIN RGB TILE URL
// Used by MapLibre real 3D terrain
// ======================================================

function getTerrainRgbTileUrl() {
  const algorithmParams = {
    nodata_height: ELEVATION_MIN
  };

  return (
    `${TITILER_BASE_URL}/cog/tiles/WebMercatorQuad/{z}/{x}/{y}.png` +
    "?url=" +
    encodeURIComponent(ELEVATION_PATH) +
    "&nodata=0" +
    "&algorithm=terrainrgb" +
    "&algorithm_params=" +
    encodeURIComponent(
      JSON.stringify(algorithmParams)
    ) +
    "&return_mask=false"
  );
}

    const soilTypeTile =
  buildCogTileUrl(
    SOIL_TYPE_PATH,
    null,
    SOIL_TYPE_COLORMAP
  );

const soilErosionTile =
  buildCogTileUrl(
    SOIL_EROSION_PATH,
    255,
    SOIL_EROSION_COLORMAP
  );

  const airPollutionTile =
  buildCogTileUrl(
    AIR_POLLUTION_PATH,
    65535,
    AIR_POLLUTION_COLORMAP
  );

const apsiTile =
  buildCogTileUrl(
    APSI_PATH,
    255,
    APSI_COLORMAP
  );

    const map =
      new maplibregl.Map({
        container:
          mapContainer.current,

        style: {
          version: 8,

          // ==================================================
          // STATIC SOURCES
          // Dynamic Mining and LULC are added after load
          // ==================================================

          sources: {
            // --------------------------------------------
            // OSM BASEMAP
            // --------------------------------------------

            osm: {
              type: "raster",

              tiles: [
                "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              ],

              tileSize: 256,

              minzoom: 0,
              maxzoom: 19,

              attribution:
                "© OpenStreetMap contributors"
            },

            // --------------------------------------------
// SATELLITE BASEMAP
// --------------------------------------------

satellite: {
  type: "raster",

  tiles: [
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
  ],

  tileSize: 256,

  minzoom: 0,

  maxzoom: 17,

  attribution:
    "Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community"
},

            // ====================================================
// MANUAL FEATURE SELECTION HIGHLIGHT
// ====================================================

selectionHighlight: {
  type: "geojson",

  data: {
    type: "FeatureCollection",
    features: []
  }
},

// ====================================================
// SEARCH RESULT HIGHLIGHT
// ====================================================

searchHighlight: {
  type: "geojson",

  data: {
    type: "FeatureCollection",
    features: []
  }
},

environmentQueryPoint: {

  type: "geojson",

  data: {

    type: "FeatureCollection",

    features: []

  }

},


            // --------------------------------------------
// ROAD NETWORK
// --------------------------------------------

roadNetwork: {
  type: "vector",

  tiles: [
    `${PG_TILESERV_BASE_URL}/transport.road_network_web/{z}/{x}/{y}.pbf`
  ],

  minzoom: 0,
  maxzoom: 22
},

// --------------------------------------------
// RAILWAY NETWORK
// --------------------------------------------

railwayNetwork: {
  type: "vector",

  tiles: [
    `${PG_TILESERV_BASE_URL}/transport.railways_clip/{z}/{x}/{y}.pbf`
  ],

  minzoom: 0,
  maxzoom: 22
},

            // --------------------------------------------
// GEOLOGY
// --------------------------------------------

geologyVB: {
  type: "vector",

  tiles: [
    `${PG_TILESERV_BASE_URL}/geology.geology_vb/{z}/{x}/{y}.pbf`
  ],

  minzoom: 0,
  maxzoom: 22
},

// --------------------------------------------
// GEOMORPHOLOGY
// --------------------------------------------

geomorphologyVB: {
  type: "vector",

  tiles: [
    `${PG_TILESERV_BASE_URL}/geology.geomorphology_vb/{z}/{x}/{y}.pbf`
  ],

  minzoom: 0,
  maxzoom: 22
},

// --------------------------------------------
// LINEAMENT
// --------------------------------------------

lineamentVB: {
  type: "vector",

  tiles: [
    `${PG_TILESERV_BASE_URL}/geology.lineament_vb/{z}/{x}/{y}.pbf`
  ],

  minzoom: 0,
  maxzoom: 22
},


            // --------------------------------------------
// ELEVATION
// --------------------------------------------

elevation: {
  type: "raster",

  tiles: [
    elevationTile
  ],

  tileSize: 256,

  bounds:
    ELEVATION_BOUNDS
},

// --------------------------------------------
// REAL 3D TERRAIN DEM
// --------------------------------------------

terrainDEM: {
  type: "raster-dem",

  tiles: [
    terrainRgbTile
  ],

  tileSize: 256,

  encoding: "mapbox",

  bounds:
    ELEVATION_BOUNDS,

  minzoom: 0,

  maxzoom: 13
},

// --------------------------------------------
// DEM FOR HILLSHADE
// Separate from 3D terrain source
// --------------------------------------------

hillshadeDEM: {
  type: "raster-dem",

  tiles: [
    terrainRgbTile
  ],

  tileSize: 256,

  encoding: "mapbox",

  bounds:
    ELEVATION_BOUNDS,

  minzoom: 0,
  maxzoom: 13
},



            // --------------------------------------------
// AIR POLLUTION
// --------------------------------------------

airPollution: {
  type: "raster",

  tiles: [
    airPollutionTile
  ],

  tileSize: 256,

  bounds:
    AIR_POLLUTION_BOUNDS
},

// --------------------------------------------
// APSI
// --------------------------------------------

apsi: {
  type: "raster",

  tiles: [
    apsiTile
  ],

  tileSize: 256,

  bounds:
    APSI_BOUNDS
},

            // --------------------------------------------
            // VEGETATION LOSS
            // --------------------------------------------

            vegetationLoss: {
              type:
                "raster",

              tiles: [
                vegetationTile
              ],

              tileSize:
                256,

              bounds: [
                75.6635692454043,
                14.50527655573474,
                77.16950498770227,
                15.837657785140813
              ]
            },

            // --------------------------------------------
            // SOIL TYPE
            // --------------------------------------------

            soilType: {
              type: "raster",

              tiles: [
                soilTypeTile
              ],

              tileSize: 256,

              bounds:
                SOIL_TYPE_BOUNDS
            },

            // --------------------------------------------
            // SOIL EROSION
            // --------------------------------------------

            soilErosion: {
              type: "raster",

              tiles: [
                soilErosionTile
              ],

              tileSize: 256,

              bounds:
                SOIL_EROSION_BOUNDS
            },

            // --------------------------------------------
            // ENVIRONMENTAL RISK MAP
            // --------------------------------------------

            environmentalRisk: {
              type: "image",

              url: new URL(
                ENVIRONMENTAL_RISK_URL,
                window.location.origin
              ).href,

              coordinates:
                ENVIRONMENTAL_RISK_CORNERS
            },

            // --------------------------------------------
            // BALLARI DISTRICT
            // --------------------------------------------

            ballariDistrict: {
              type:
                "vector",

              tiles: [
                `${PG_TILESERV_BASE_URL}/admin.ballari_district/{z}/{x}/{y}.pbf`
              ],

              minzoom:
                0,

              maxzoom:
                22
            },

            // --------------------------------------------
            // VIJAYANAGARA DISTRICT
            // --------------------------------------------

            vijayanagaraDistrict: {
              type:
                "vector",

              tiles: [
                `${PG_TILESERV_BASE_URL}/admin.vijayanagara_district/{z}/{x}/{y}.pbf`
              ],

              minzoom:
                0,

              maxzoom:
                22
            },

            // --------------------------------------------
            // TALUK
            // --------------------------------------------

            taluks: {
              type:
                "vector",

              tiles: [
                `${PG_TILESERV_BASE_URL}/admin.vb_taluk/{z}/{x}/{y}.pbf`
              ],

              minzoom:
                0,

              maxzoom:
                22
            },

            // --------------------------------------------
            // DRAINAGE NETWORK
            // --------------------------------------------

            drainageNetwork: {
              type: "vector",

              tiles: [
                `${PG_TILESERV_BASE_URL}/environment.drainage_network/{z}/{x}/{y}.pbf`
              ],

              minzoom: 0,
              maxzoom: 22
            },

            // --------------------------------------------
            // WATERSHED
            // --------------------------------------------

            watershedVB: {
              type: "vector",

              tiles: [
                `${PG_TILESERV_BASE_URL}/environment.vb_watershed/{z}/{x}/{y}.pbf`
              ],

              minzoom: 0,
              maxzoom: 22
            },

            // --------------------------------------------
            // EXPIRED MINING LEASE
            // --------------------------------------------

            expiredMiningLease: {
              type: "vector",

              tiles: [
                `${PG_TILESERV_BASE_URL}/mining.expired_mining_lease/{z}/{x}/{y}.pbf`
              ],

              minzoom: 0,
              maxzoom: 22
            },

            // --------------------------------------------
// PRESENT MINING LEASE
// --------------------------------------------

presentMiningLease: {
  type: "vector",

  tiles: [
    `${PG_TILESERV_BASE_URL}/mining.mining_lease/{z}/{x}/{y}.pbf`
  ],

  minzoom: 0,
  maxzoom: 22
},
          },


          // ==================================================
          // STATIC LAYERS
          // ==================================================

          layers: [
            // BASEMAP

            // =====================================================
// STREET BASEMAP
// =====================================================

{
  id:
    "osm-basemap",

  type:
    "raster",

  source:
    "osm",

  layout: {
    visibility:
      baseMapType === "street"
        ? "visible"
        : "none"
  }
},

// =====================================================
// SATELLITE BASEMAP
// =====================================================

{
  id:
    "satellite-basemap",

  type:
    "raster",

  source:
    "satellite",

  layout: {
    visibility:
      baseMapType === "satellite"
        ? "visible"
        : "none"
  }
},

            {
  id:
    "environment-query-halo",

  type:
    "circle",

  source:
    "environmentQueryPoint",

  paint: {

    "circle-radius":
      10,

    "circle-color":
      "#4ffff6",

    "circle-opacity":
      0.18,

    "circle-stroke-width":
      0

  }
},

{
  id:
    "environment-query-point",

  type:
    "circle",

  source:
    "environmentQueryPoint",

  paint: {

    "circle-radius":
      4,

    "circle-color":
      "#4ffff6",

    "circle-stroke-color":
      "#ffffff",

    "circle-stroke-width":
      1.5

  }
},

            
            // --------------------------------------------
// TERRAIN HILLSHADE
// Visible only in Explore 3D
// --------------------------------------------

{
  id: "terrain-hillshade",

  type: "hillshade",

  source: "hillshadeDEM",

  layout: {
    visibility: "none"
  },

  paint: {
    "hillshade-exaggeration": 0.35,

    "hillshade-shadow-color":
      "#3f382f",

    "hillshade-highlight-color":
      "#ffffff",

    "hillshade-accent-color":
      "#6b604f",

    "hillshade-illumination-direction":
      315,

    "hillshade-illumination-anchor":
      "viewport"
  }
},

            // ELEVATION

{
  id:
    "elevation-layer",

  type:
    "raster",

  source:
    "elevation",

  layout: {
    visibility:
      layers.elevation
        ? "visible"
        : "none"
  },

  paint: {
    "raster-opacity":
      0.82,

    "raster-resampling":
      "linear"
  }
},



// =====================================================
// GEOLOGY
// =====================================================

{
  id: "geology-fill",

  type: "fill",

  source: "geologyVB",

  "source-layer":
    "geology.geology_vb",

  layout: {
    visibility:
      layers.geology
        ? "visible"
        : "none"
  },

  paint: {
    "fill-color": [
      "match",
      ["get", "age"],

      "ARCHAEAN",
      "#a6611a",

      "ARCHAEAN - PROTEROZOIC",
      "#dfc27d",

      "ARCHAEAN- PROTEROZOIC",
      "#d8b365",

      "ARCHAEAN- PALAEOPROTEROZOIC",
      "#bf812d",

      "PALAEOPROTEROZOIC",
      "#80cdc1",

      "PROTEROZOIC",
      "#35978f",

      "MESOPROTEROZOIC",
      "#01665e",

      "NEOPROTEROZOIC",
      "#5aae61",

      "NEOPROTEROZOIC - CAMBRIAN",
      "#a6dba0",

      "LATE CRETACEOUS - PALAEOCENE",
      "#f46d43",

      "CENOZOIC",
      "#fdae61",

      "MIOCENE - PLIOCENE",
      "#fee08b",

      "QUATERNARY",
      "#ffffbf",

      "#999999"
    ],

    "fill-opacity":
      0.58
  }
},


{
  id:
    "geology-outline",

  type:
    "line",

  source:
    "geologyVB",

  "source-layer":
    "geology.geology_vb",

  layout: {
    visibility:
      layers.geology
        ? "visible"
        : "none"
  },

  paint: {
    "line-color":
      "#4d3928",

    "line-width":
      0.7,

    "line-opacity":
      0.8
  }
},

// =====================================================
// GEOMORPHOLOGY
// =====================================================

{
  id:
    "geomorphology-fill",

  type:
    "fill",

  source:
    "geomorphologyVB",

  "source-layer":
    "geology.geomorphology_vb",

  layout: {
    visibility:
      layers.geomorphology
        ? "visible"
        : "none"
  },

  paint: {
    "fill-color": [
      "match",
      ["get", "legend_sho"],

      "Waterbodies-Other",
      "#4ea3d8",

      "Waterbody - River",
      "#2171b5",

      "Low Dissected Hills and Valleys",
      "#c2a56b",

      "Moderately Dissected Hills and Valleys",
      "#a77c43",

      "Highly Dissected Hills and Valleys",
      "#7b542d",

      "Pediment Pediplain Complex",
      "#e5d8a8",

      "Low Dissected Plateau",
      "#d9a96c",

      "Moderately Dissected Plateau",
      "#bd7e45",

      "Highly Dissected Plateau",
      "#8c542d",

      "Flood Plain",
      "#b8e186",

      "Alluvial Plain",
      "#d9f0a3",

      "Quarry and Mine Dump",
      "#8c6d5a",

      "Dam and Reservoir",
      "#2b8cbe",

      "Coastal Plain",
      "#f6e8c3",

      "Aeolian Sand Dune",
      "#fdd49e",

      "Aeolian Sand Sheet",
      "#fee8c8",

      "Aeolian dune complex",
      "#fdbb84",

      "Anthropogenic terrain",
      "#969696",

      "Piedmont Slope",
      "#c994c7",

      "Bajada",
      "#dfc27d",

      "Salt Pan",
      "#f7f7f7",

      "Offshore Island",
      "#80cdc1",

      "Sea Stacks",
      "#35978f",

      "#bdbdbd"
    ],

    "fill-opacity":
      0.55
  }
},

{
  id:
    "geomorphology-outline",

  type:
    "line",

  source:
    "geomorphologyVB",

  "source-layer":
    "geology.geomorphology_vb",

  layout: {
    visibility:
      layers.geomorphology
        ? "visible"
        : "none"
  },

  paint: {
    "line-color":
      "#44523f",

    "line-width":
      0.6,

    "line-opacity":
      0.75
  }
},

// =====================================================
// LINEAMENT
// =====================================================

{
  id:
    "lineament-layer",

  type:
    "line",

  source:
    "lineamentVB",

  "source-layer":
    "geology.lineament_vb",

  layout: {
    visibility:
      layers.lineament
        ? "visible"
        : "none"
  },

  paint: {
    "line-color": [
      "match",
      ["get", "l2descript"],

      "Fault",
      "#ff0000",

      "Shear zone",
      "#9c27b0",

      "Dyke",
      "#ff9800",

      "Joint/Fracture",
      "#e91e63",

      "Axial trace of fold",
      "#673ab7",

      "Drainage parallel",
      "#2196f3",

      "Ridge parallel",
      "#795548",

      "Scarp parallel",
      "#4caf50",

      "Parallel to shoreline",
      "#00bcd4",

      "Break-in slope",
      "#607d8b",

      "#ff4d4d"
    ],

    "line-width": [
      "interpolate",
      ["linear"],
      ["zoom"],

      7, 0.8,
      10, 1.6,
      13, 2.5
    ],

    "line-opacity":
      0.9
  }
},

// =====================================================
// DRAINAGE NETWORK
// =====================================================

{
  id:
    "drainage-layer",

  type:
    "line",

  source:
    "drainageNetwork",

  "source-layer":
    "environment.drainage_network",

  
  minzoom: 9.5,

  layout: {
    visibility:
      layers.drainage
        ? "visible"
        : "none",

    "line-cap":
      "round",

    "line-join":
      "round"
  },

  paint: {

    "line-color":
      "#2196f3",

    "line-opacity":
      0.85,

    "line-width": [
      "interpolate",
      ["linear"],
      ["coalesce", ["get", "riv_ord"], 1],

      1, 0.6,
      3, 1.0,
      5, 1.8,
      7, 2.8
    ]
  }
},

// =====================================================
// WATERSHED
// =====================================================

{
  id: "watershed-fill",

  type: "fill",

  source: "watershedVB",

  "source-layer":
    "environment.vb_watershed",

  layout: {
    visibility:
      layers.watershed
        ? "visible"
        : "none"
  },

  paint: {
    "fill-color": "#6baed6",
    "fill-opacity": 0.10
  }
},

{
  id: "watershed-outline",

  type: "line",

  source: "watershedVB",

  "source-layer":
    "environment.vb_watershed",

  layout: {
    visibility:
      layers.watershed
        ? "visible"
        : "none"
  },

  paint: {
    "line-color": "#ee0a0a",

    "line-width": [
      "interpolate",
      ["linear"],
      ["zoom"],

      7, 0.7,
      10, 1.2,
      13, 2.0
    ],

    "line-opacity": 0.85
  }
},

// =====================================================
// ROAD NETWORK
// =====================================================

{
  id: "road-network-layer",

  type: "line",

  source: "roadNetwork",

  "source-layer":
    "transport.road_network_web",

  layout: {
    visibility:
      layers.roadNetwork
        ? "visible"
        : "none",

    "line-cap": "round",
    "line-join": "round"
  },

  paint: {

    "line-color": [
      "match",
      ["get", "fclass"],

      "trunk",
      "#d95f02",

      "primary",
      "#f28e2b",

      "secondary",
      "#f6b94a",

      "tertiary",
      "#f7d794",

      "#d6c7a1"
    ],

    "line-width": [
      "interpolate",
      ["linear"],
      ["zoom"],

      7,
      [
        "match",
        ["get", "fclass"],
        "trunk", 1.8,
        "primary", 1.5,
        "secondary", 1.1,
        "tertiary", 0.7,
        0.6
      ],

      11,
      [
        "match",
        ["get", "fclass"],
        "trunk", 4.5,
        "primary", 3.6,
        "secondary", 2.7,
        "tertiary", 1.8,
        1.5
      ],

      15,
      [
        "match",
        ["get", "fclass"],
        "trunk", 7,
        "primary", 5.5,
        "secondary", 4,
        "tertiary", 2.8,
        2
      ]
    ],

    "line-opacity": 0.9
  }
},

// =====================================================
// RAILWAY CASING
// =====================================================

{
  id: "railway-casing",

  type: "line",

  source: "railwayNetwork",

  "source-layer":
    "transport.railways_clip",

  layout: {
    visibility:
      layers.railwayNetwork
        ? "visible"
        : "none",

    "line-cap": "round",
    "line-join": "round"
  },

  paint: {
    "line-color": "#292929",

    "line-width": [
      "interpolate",
      ["linear"],
      ["zoom"],
      7, 2,
      11, 3.5,
      15, 5
    ],

    "line-opacity": 0.95
  }
},

// =====================================================
// RAILWAY DASH
// =====================================================

{
  id: "railway-dash",

  type: "line",

  source: "railwayNetwork",

  "source-layer":
    "transport.railways_clip",

  layout: {
    visibility:
      layers.railwayNetwork
        ? "visible"
        : "none"
  },

  paint: {
    "line-color": "#f2f2f2",

    "line-width": [
      "interpolate",
      ["linear"],
      ["zoom"],
      7, 0.8,
      11, 1.3,
      15, 2
    ],

    "line-dasharray":
      [2, 2],

    "line-opacity":
      0.95
  }
},

// =====================================================
// EXPIRED MINING LEASE
// =====================================================

{
  id: "expired-mining-lease-fill",

  type: "fill",

  source: "expiredMiningLease",

  "source-layer":
    "mining.expired_mining_lease",

  layout: {
    visibility:
      layers.expiredMiningLease
        ? "visible"
        : "none"
  },

  paint: {
    "fill-color":
      "#ff8c42",

    "fill-opacity":
      0.28
  }
},

{
  id: "expired-mining-lease-outline",

  type: "line",

  source: "expiredMiningLease",

  "source-layer":
    "mining.expired_mining_lease",

  layout: {
    visibility:
      layers.expiredMiningLease
        ? "visible"
        : "none"
  },

  paint: {
    "line-color":
      "#ff6b00",

    "line-width": [
      "interpolate",
      ["linear"],
      ["zoom"],

      7, 1.2,
      10, 2.0,
      13, 3.0
    ],

    "line-opacity":
      0.95,

    "line-dasharray":
      [3, 2]
  }
},

// =====================================================
// PRESENT MINING LEASE
// =====================================================

{
  id: "present-mining-lease-fill",

  type: "fill",

  source: "presentMiningLease",

  "source-layer":
    "mining.mining_lease",

  layout: {
    visibility:
      layers.presentMiningLease
        ? "visible"
        : "none"
  },

  paint: {
    "fill-color":
      "#00c853",

    "fill-opacity":
      0.18
  }
},

{
  id: "present-mining-lease-outline",

  type: "line",

  source: "presentMiningLease",

  "source-layer":
    "mining.mining_lease",

  layout: {
    visibility:
      layers.presentMiningLease
        ? "visible"
        : "none"
  },

  paint: {
    "line-color":
      "#00e676",

    "line-width": [
      "interpolate",
      ["linear"],
      ["zoom"],

      7, 1.4,
      10, 2.2,
      13, 3.2
    ],

    "line-opacity":
      1
  }
},

// AIR POLLUTION
{
  id:
    "air-pollution-layer",

  type:
    "raster",

  source:
    "airPollution",

  layout: {
    visibility:
      layers.airPollution
        ? "visible"
        : "none"
  },

  paint: {
    "raster-opacity":
      0.78,

    "raster-resampling":
      "nearest"
  }
},

// APSI
{
  id:
    "apsi-layer",

  type:
    "raster",

  source:
    "apsi",

  layout: {
    visibility:
      layers.apsi
        ? "visible"
        : "none"
  },

  paint: {
    "raster-opacity":
      0.78,

    "raster-resampling":
      "nearest"
  }
},

            // SOIL TYPE
            {
              id:
                "soil-type-layer",

              type:
                "raster",

              source:
                "soilType",

              layout: {
                visibility:
                  layers.soilType
                    ? "visible"
                    : "none"
              },

              paint: {
                "raster-opacity":
                  0.8,

                "raster-resampling":
                  "nearest"
              }
            },

            // SOIL EROSION
            {
              id:
                "soil-erosion-layer",

              type:
                "raster",

              source:
                "soilErosion",

              layout: {
                visibility:
                  layers.soilErosion
                    ? "visible"
                    : "none"
              },

              paint: {
                "raster-opacity":
                  0.8,

                "raster-resampling":
                  "nearest"
              }
            },

            // ENVIRONMENTAL RISK MAP
            {
              id:
                "environmental-risk-layer",

              type:
                "raster",

              source:
                "environmentalRisk",

              layout: {
                visibility:
                  layers.environmentalRisk
                    ? "visible"
                    : "none"
              },

              paint: {
                "raster-opacity":
                  0.8,

                "raster-resampling":
                  "nearest"
              }
            },

            // VEGETATION LOSS

            {
              id:
                "vegetation-loss",

              type:
                "raster",

              source:
                "vegetationLoss",

              layout: {
                visibility:
                  layers.vegetationLoss
                    ? "visible"
                    : "none"
              },

              paint: {
                "raster-opacity":
                  0.72,

                "raster-resampling":
                  "nearest"
              }
            },

            {
  id: "selection-highlight-fill",

  type: "fill",

  source: "selectionHighlight",

  filter: [
    "==",
    ["geometry-type"],
    "Polygon"
  ],

  paint: {
    "fill-color": "#00e5ff",
    "fill-opacity": 0.20
  }
},

{
  id: "selection-highlight-line",

  type: "line",

  source: "selectionHighlight",

  filter: [
    "in",
    ["geometry-type"],
    ["literal", [
      "LineString",
      "Polygon"
    ]]
  ],

  paint: {
    "line-color": "#00e5ff",

    "line-width": 4,

    "line-opacity": 1
  }
},

{
  id: "selection-highlight-point",

  type: "circle",

  source: "selectionHighlight",

  filter: [
    "==",
    ["geometry-type"],
    "Point"
  ],

  paint: {
    "circle-radius": 8,

    "circle-color": "#00e5ff",

    "circle-opacity": 0.30,

    "circle-stroke-color": "#00e5ff",

    "circle-stroke-width": 3
  }
},

{
  id: "search-highlight-fill",

  type: "fill",

  source: "searchHighlight",

  filter: [
    "==",
    ["geometry-type"],
    "Polygon"
  ],

  paint: {
    "fill-color": "#4ffff6",
    "fill-opacity": 0.16
  }
},

{
  id: "search-highlight-line",

  type: "line",

  source: "searchHighlight",

  filter: [
    "in",
    ["geometry-type"],
    [
      "literal",
      [
        "LineString",
        "Polygon"
      ]
    ]
  ],

  layout: {
    "line-cap": "round",
    "line-join": "round"
  },

  paint: {
    "line-color": "#4ffff6",

    "line-width": [
      "interpolate",
      ["linear"],
      ["zoom"],

      7, 3,
      11, 5,
      15, 7
    ],

    "line-opacity": 1
  }
},



            // BALLARI DISTRICT

            {
              id:
                "ballari-district-outline",

              type:
                "line",

              source:
                "ballariDistrict",

              "source-layer":
                "admin.ballari_district",

              layout: {
                visibility:
                  layers.districtBoundary
                    ? "visible"
                    : "none"
              },

              paint: {
                "line-color":
                  "#fff3c4",

                "line-width":
                  2.5
              }
            },

            // VIJAYANAGARA DISTRICT

            {
              id:
                "vijayanagara-district-outline",

              type:
                "line",

              source:
                "vijayanagaraDistrict",

              "source-layer":
                "admin.vijayanagara_district",

              layout: {
                visibility:
                  layers.districtBoundary
                    ? "visible"
                    : "none"
              },

              paint: {
                "line-color":
                  "#fff3c4",

                "line-width":
                  2.5
              }
            },

            // TALUK

            {
              id:
                "taluk-outline",

              type:
                "line",

              source:
                "taluks",

              "source-layer":
                "admin.vb_taluk",

              layout: {
                visibility:
                  layers.talukBoundary
                    ? "visible"
                    : "none"
              },

              paint: {
                "line-color":
                  "#ffffff",

                "line-width":
                  1,

                "line-opacity":
                  0.75,

                "line-dasharray":
                  [3, 2]
              }
            }
          ]
        },

            

        center: [
          76.55,
          15.10
        ],

        zoom:
          8.4,

        pitch:
          0,

        bearing:
          0
      });

    // On small screens show both districts in full
    if (window.innerWidth < 1100) {
      map.fitBounds(STUDY_AREA_BOUNDS, {
        padding: 16,
        duration: 0
      });
    }

    // ====================================================
    // CONTROLS
    // ====================================================

    map.addControl(
      new maplibregl.NavigationControl({
        visualizePitch:
          true
      }),

      "top-right"
    );

    map.addControl(
      new maplibregl.ScaleControl({
        maxWidth:
          120,

        unit:
          "metric"
      }),

      "bottom-left"
    );

        // ====================================================
    // MAP LOAD
    // ====================================================

    map.on(
      "load",
      () => {
        console.log(
          "MINING DIGITAL TWIN MAP LOADED"
        );

        mapReadyRef.current =
          true;

        map.resize();

        // On phones the map credits start folded behind their "i" button
        if (
          window.innerWidth < 600 ||
          window.innerHeight <= 500
        ) {
          map
            .getContainer()
            .querySelector(".maplibregl-ctrl-attrib")
            ?.classList.remove("maplibregl-compact-show");
        }

        // ====================================================
        // FORCE GEOLOGY LAYERS ABOVE BASEMAP
        // ====================================================

        const geologyLayerOrder = [
          "geology-fill",
          "geology-outline",

          "geomorphology-fill",
          "geomorphology-outline",

          "watershed-fill",
          "watershed-outline",

          "road-network-layer",

          "railway-casing",
          "railway-dash",

          "lineament-layer",
          "drainage-layer",

          "expired-mining-lease-fill",
          "expired-mining-lease-outline",

          "selection-highlight-fill",
          "selection-highlight-line",
          "selection-highlight-point",

          "search-highlight-fill",
          "search-highlight-line",

          "environment-query-halo",
          "environment-query-point",

        ];

        geologyLayerOrder.forEach(
          (layerId) => {

            if (
              map.getLayer(layerId)
            ) {

              const beforeLayer =
                map.getLayer(
                  "ballari-district-outline"
                )
                  ? "ballari-district-outline"
                  : undefined;

              if (beforeLayer) {
                map.moveLayer(
                  layerId,
                  beforeLayer
                );
              } else {
                map.moveLayer(
                  layerId
                );
              }
            }
          }
        );

        // Load currently selected historical year
        applyHistoricalYear(
          map,
          currentYearRef.current,
          currentLayersRef.current
        );
      }
    );


    // ====================================================
    // FEATURE INSPECTOR - CLICK
    // ====================================================

    map.on("click", (event) => {

      // ====================================================
// ENVIRONMENT LOCATION PICK MODE
// ====================================================

if (
  environmentPickModeRef.current
) {

  const latitude =
    event.lngLat.lat;

  const longitude =
    event.lngLat.lng;


  if (
    onEnvironmentPointSelectRef.current
  ) {

    onEnvironmentPointSelectRef.current({
      latitude,
      longitude
    });

  }


  return;
}

      const inspectableLayers = [
  "mining-fill",
  "expired-mining-lease-fill",
  "present-mining-lease-fill",

  "geology-fill",
        "geomorphology-fill",

        "watershed-fill",

        "drainage-layer",
        "lineament-layer",

        "road-network-layer",
        "railway-casing"
      ].filter((layerId) =>
        map.getLayer(layerId)
      );

      if (inspectableLayers.length === 0) {
        return;
      }

      const tolerance = 5;

      const clickBox = [
        [
          event.point.x - tolerance,
          event.point.y - tolerance
        ],
        [
          event.point.x + tolerance,
          event.point.y + tolerance
        ]
      ];

      const features =
        map.queryRenderedFeatures(
          clickBox,
          {
            layers:
              inspectableLayers
          }
        );

      if (
  !features ||
  features.length === 0
) {


  const highlightSource =
    map.getSource(
      "selectionHighlight"
    );

  if (highlightSource) {

    highlightSource.setData({
      type: "FeatureCollection",
      features: []
    });
  }

  if (onFeatureSelect) {
    onFeatureSelect(null);
  }

  return;
}

      const feature =
        features[0];

      
      // ====================================================
// UPDATE MAP SELECTION HIGHLIGHT
// ====================================================

const highlightSource =
  map.getSource(
    "selectionHighlight"
  );

if (
  highlightSource &&
  feature.geometry
) {

  highlightSource.setData({
    type: "FeatureCollection",

    features: [
      {
        type: "Feature",

        geometry:
          feature.geometry,

        properties:
          feature.properties || {}
      }
    ]
  });
}


      const selectedFeature = {

        layerId:
          feature.layer.id,

        source:
          feature.source,

        sourceLayer:
          feature.sourceLayer || null,

        properties:
          feature.properties || {},

        coordinates: {
          lng:
            event.lngLat.lng,

          lat:
            event.lngLat.lat
        }
      };

    

      if (onFeatureSelect) {
        onFeatureSelect(
          selectedFeature
        );
      }
    });


    // ====================================================
    // FEATURE INSPECTOR - POINTER CURSOR
    // ====================================================

    map.on("mousemove", (event) => {

      const inspectableLayers = [
  "mining-fill",
  "expired-mining-lease-fill",
  "present-mining-lease-fill",

  "geology-fill",
        "geomorphology-fill",

        "watershed-fill",

        "drainage-layer",
        "lineament-layer",

        "road-network-layer",
        "railway-casing"
      ].filter((layerId) =>
        map.getLayer(layerId)
      );

      if (inspectableLayers.length === 0) {
        map.getCanvas().style.cursor = "";
        return;
      }

      const tolerance = 3;

      const hoverBox = [
        [
          event.point.x - tolerance,
          event.point.y - tolerance
        ],
        [
          event.point.x + tolerance,
          event.point.y + tolerance
        ]
      ];

      const features =
        map.queryRenderedFeatures(
          hoverBox,
          {
            layers:
              inspectableLayers
          }
        );

      map.getCanvas().style.cursor =
        features.length > 0
          ? "pointer"
          : "";
    });


    // ====================================================
    // MAP ERROR
    // ====================================================

    map.on(
      "error",
      (event) => {
        console.error(
          "MAP ERROR:",
          event.error
        );
      }
    );

    mapRef.current =
  map;

return () => {

  mapReadyRef.current =
    false;

  if (
    mapRef.current === map
  ) {
    mapRef.current =
      null;
  }

  map.remove();
};

}, []);


// ====================================================
// SEARCH & LOCATE
// ====================================================

useEffect(() => {

  const map =
    mapRef.current;

  if (
    !map ||
    !mapReadyRef.current
  ) {
    return;
  }


  // --------------------------------------------
  // SEARCH HIGHLIGHT SOURCE
  // --------------------------------------------

  const highlightSource =
    map.getSource(
      "searchHighlight"
    );

  if (
  selectedSearchResult?.category === "watchlist" &&
  Array.isArray(
    selectedSearchResult.center
  )
) {

  map.flyTo({
    center:
      selectedSearchResult.center,

    zoom:
      selectedSearchResult.zoom || 13,

    duration: 1200
  });

  return;
}


  // --------------------------------------------
  // CLEAR SEARCH HIGHLIGHT
  // --------------------------------------------

  if (!selectedSearchResult) {

    if (highlightSource) {

      highlightSource.setData({
        type: "FeatureCollection",
        features: []
      });

    }

    return;
  }


  // --------------------------------------------
  // ADD SEARCHED FEATURE GEOMETRY
  // --------------------------------------------

  if (
    highlightSource &&
    selectedSearchResult.geometry
  ) {

    let geometry =
      selectedSearchResult.geometry;


    // Handles geometry if API happens
    // to return JSON as a string
    if (
      typeof geometry === "string"
    ) {

      try {
        geometry =
          JSON.parse(geometry);
      } catch {
        geometry = null;
      }

    }


    if (geometry) {

      highlightSource.setData({

        type:
          "FeatureCollection",

        features: [
          {
            type:
              "Feature",

            properties: {
              category:
                selectedSearchResult.category,

              title:
                selectedSearchResult.title
            },

            geometry
          }
        ]

      });

    }

  }


  // --------------------------------------------
  // LOCATE RESULT
  // --------------------------------------------

  const {
    west,
    south,
    east,
    north,
    longitude,
    latitude
  } = selectedSearchResult;


  const hasBounds =
    Number.isFinite(Number(west)) &&
    Number.isFinite(Number(south)) &&
    Number.isFinite(Number(east)) &&
    Number.isFinite(Number(north));


  if (hasBounds) {

    const width =
      Math.abs(
        Number(east) -
        Number(west)
      );

    const height =
      Math.abs(
        Number(north) -
        Number(south)
      );


    if (
      width < 0.0005 &&
      height < 0.0005
    ) {

      map.flyTo({

        center: [
          Number(longitude),
          Number(latitude)
        ],

        zoom: 16,

        duration: 1200,

        essential: true

      });

      return;
    }


    map.fitBounds(
      [
        [
          Number(west),
          Number(south)
        ],

        [
          Number(east),
          Number(north)
        ]
      ],
      {
        padding: measureMapPadding(
          map.getContainer()
        ),

        maxZoom: 15,

        duration: 1200
      }
    );

    return;
  }


  // --------------------------------------------
  // CENTER FALLBACK
  // --------------------------------------------

  if (
    Number.isFinite(
      Number(longitude)
    ) &&
    Number.isFinite(
      Number(latitude)
    )
  ) {

    map.flyTo({

      center: [
        Number(longitude),
        Number(latitude)
      ],

      zoom: 14,

      duration: 1200,

      essential: true

    });

  }

}, [selectedSearchResult]);


// ====================================================
// CLEAR MAP HIGHLIGHT WHEN INSPECTOR CLOSES
// ====================================================

useEffect(() => {

  if (
    selectedFeature !== null
  ) {
    return;
  }

  const map =
    mapRef.current;

  if (
    !map ||
    !mapReadyRef.current
  ) {
    return;
  }

  const highlightSource =
    map.getSource(
      "selectionHighlight"
    );

  if (!highlightSource) {
    return;
  }

  highlightSource.setData({
    type: "FeatureCollection",
    features: []
  });

}, [selectedFeature]);

  // ======================================================
// 2D / REAL 3D TERRAIN
// ======================================================

useEffect(() => {
  const map =
    mapRef.current;

  if (!map) {
    return;
  }

  if (!mapReadyRef.current) {
    return;
  }

  // ====================================================
  // EXPLORE 3D
  // ====================================================

  if (mode === "3d") {

    if (
      map.getSource(
        "terrainDEM"
      )
    ) {

      map.setTerrain({
        source:
          "terrainDEM",

        exaggeration:
          1.5
      });
    }

    if (
  map.getLayer(
    "terrain-hillshade"
  )
) {
  map.setLayoutProperty(
    "terrain-hillshade",
    "visibility",
    "visible"
  );
}

    map.easeTo({
      pitch:
        62,

      bearing:
        -20,

      zoom:
        9.2,

      duration:
        1200
    });

  }

  // ====================================================
  // BACK TO 2D
  // ====================================================

  else {

    // Remove terrain deformation
    map.setTerrain(null);

    if (
  map.getLayer(
    "terrain-hillshade"
  )
) {
  map.setLayoutProperty(
    "terrain-hillshade",
    "visibility",
    "none"
  );
}

    map.easeTo({
      pitch:
        0,

      bearing:
        0,

      zoom:
        8.4,

      duration:
        1000
    });

  }

}, [mode]);
  // ======================================================
  // HISTORICAL TIMELINE
  // ======================================================

  useEffect(() => {
    currentYearRef.current =
      Number(year);

    const map =
      mapRef.current;

    if (!map) {
      return;
    }

    if (
      !mapReadyRef.current
    ) {
      return;
    }

    applyHistoricalYear(
      map,
      Number(year),
      currentLayersRef.current
    );
  }, [year]);

  // ======================================================
  // LAYER CHECKBOX VISIBILITY
  // ======================================================

  useEffect(() => {
    currentLayersRef.current =
      layers;

    const map =
      mapRef.current;

    if (!map) {
      return;
    }

    if (
      !mapReadyRef.current
    ) {
      return;
    }

    const setVisibility = (
      layerId,
      visible
    ) => {
      if (
        map.getLayer(layerId)
      ) {
        map.setLayoutProperty(
          layerId,
          "visibility",
          visible
            ? "visible"
            : "none"
        );
      }
    };

    // ====================================================
// BASEMAP SELECTION
// ====================================================

setVisibility(
  "osm-basemap",
  baseMapType === "street"
);

setVisibility(
  "satellite-basemap",
  baseMapType === "satellite"
);

    // Vegetation Loss
    setVisibility(
      "vegetation-loss",
      layers.vegetationLoss
    );

    // District boundaries
    setVisibility(
      "ballari-district-outline",
      layers.districtBoundary
    );

    setVisibility(
      "vijayanagara-district-outline",
      layers.districtBoundary
    );

    // Taluk
    setVisibility(
      "taluk-outline",
      layers.talukBoundary
    );

    // Mining
    setVisibility(
      "mining-fill",
      layers.mining
    );

    setVisibility(
      "mining-outline",
      layers.mining
    );

    // LULC
    const lulcAvailable =
      Boolean(
        LULC_CONFIG[
          Number(year)
        ]
      );

    setVisibility(
      "lulc-layer",
      layers.lulc &&
        lulcAvailable
    );

    // NDVI
    setVisibility(
      "ndvi-layer",
      layers.ndvi
    );

    setVisibility(
     "lst-layer",
     layers.lst
    );

    setVisibility(
      "bsi-layer",
     layers.bsi
    );

    // Drainage Density
    setVisibility(
      "drainage-density-layer",
      layers.drainageDensity
    );

    // Turbidity - only available for 2025
    setVisibility(
      "turbidity-layer",
      layers.turbidity &&
        Number(year) === 2025
    );

    // Waterbody Shrinkage - only available for 2025
    setVisibility(
      "water-shrinkage-layer",
      layers.waterShrinkage &&
        Number(year) === 2025
    );

    // Soil Type
    setVisibility(
      "soil-type-layer",
      layers.soilType
    );

    // Soil Erosion
    setVisibility(
      "soil-erosion-layer",
      layers.soilErosion
    );

    // Environmental Risk Map
    setVisibility(
      "environmental-risk-layer",
      layers.environmentalRisk
    );

    // Air Pollution
setVisibility(
  "air-pollution-layer",
  layers.airPollution
);

// APSI
setVisibility(
  "apsi-layer",
  layers.apsi
);

// Elevation
setVisibility(
  "elevation-layer",
  layers.elevation
);

// Geology
setVisibility(
  "geology-fill",
  layers.geology
);

setVisibility(
  "geology-outline",
  layers.geology
);

// Geomorphology
setVisibility(
  "geomorphology-fill",
  layers.geomorphology
);

setVisibility(
  "geomorphology-outline",
  layers.geomorphology
);

// Lineament
setVisibility(
  "lineament-layer",
  layers.lineament
);

// Drainage
setVisibility(
  "drainage-layer",
  layers.drainage
);

// Expired Mining Lease
setVisibility(
  "expired-mining-lease-fill",
  layers.expiredMiningLease
);

setVisibility(
  "expired-mining-lease-outline",
  layers.expiredMiningLease
);

// Present Mining Lease
setVisibility(
  "present-mining-lease-fill",
  layers.presentMiningLease
);

setVisibility(
  "present-mining-lease-outline",
  layers.presentMiningLease
);

// Watershed
setVisibility(
  "watershed-fill",
  layers.watershed
);

setVisibility(
  "watershed-outline",
  layers.watershed
);

// Road Network
setVisibility(
  "road-network-layer",
  layers.roadNetwork
);

// Railway Network
setVisibility(
  "railway-casing",
  layers.railwayNetwork
);

setVisibility(
  "railway-dash",
  layers.railwayNetwork
);


  }, [
  layers,
  year,
  baseMapType
]);

  // ======================================================
  // DYNAMIC LULC LEGEND
  // This hook is correctly INSIDE MapView
  // ======================================================

  useEffect(() => {
    if (
      !onLulcLegendChange
    ) {
      return;
    }

    const selectedYear =
      Number(year);

    const config =
      LULC_CONFIG[
        selectedYear
      ];

    // No LULC for 2000 / 2005,
    // or LULC checkbox is off
    if (
      !config ||
      !layers.lulc
    ) {
      onLulcLegendChange([]);
      return;
    }

    const legend =
      Object.entries(
        config.classes
      ).map(
        ([value, info]) => ({
          value:
            Number(value),

          name:
            info.name,

          color:
            info.color
        })
      );

    onLulcLegendChange(
      legend
    );
  }, [
    year,
    layers.lulc,
    onLulcLegendChange
  ]);

// ======================================================
// DYNAMIC NDVI LEGEND
// ======================================================

useEffect(() => {
  if (
    !onNdviLegendChange
  ) {
    return;
  }

  if (!layers.ndvi) {
    onNdviLegendChange([]);
    return;
  }

  const legend =
    Object.entries(
      NDVI_CLASSES
    ).map(
      ([value, info]) => ({
        value:
          Number(value),

        name:
          info.name,

        color:
          info.color
      })
    );

  onNdviLegendChange(
    legend
  );

}, [
  layers.ndvi,
  onNdviLegendChange
]);

useEffect(() => {

  const map =
    mapRef.current;


  if (
    !map ||
    !mapReadyRef.current ||
    !environmentPoint
  ) {
    return;
  }


  const source =
    map.getSource(
      "environmentQueryPoint"
    );


  if (!source) {
    return;
  }


  source.setData({

    type:
      "FeatureCollection",

    features: [

      {
        type:
          "Feature",

        properties:
          {},

        geometry: {

          type:
            "Point",

          coordinates: [

            Number(
              environmentPoint.longitude
            ),

            Number(
              environmentPoint.latitude
            )

          ]

        }

      }

    ]

  });

}, [
  environmentPoint
]);

// ======================================================
// CHANGE HOTSPOT SELECTED POINT
// ======================================================

useEffect(() => {

  const map =
    mapRef.current;


  if (
    !map ||
    !mapReadyRef.current
  ) {
    return;
  }


  const sourceId =
    "hotspot-selected-point";

  const haloLayerId =
    "hotspot-selected-point-halo";

  const coreLayerId =
    "hotspot-selected-point-core";


  const removeHotspotMarker = () => {

    if (
      map.getLayer(coreLayerId)
    ) {
      map.removeLayer(coreLayerId);
    }


    if (
      map.getLayer(haloLayerId)
    ) {
      map.removeLayer(haloLayerId);
    }


    if (
      map.getSource(sourceId)
    ) {
      map.removeSource(sourceId);
    }

  };


  if (
    !hotspotMode ||
    !environmentPoint ||
    !hotspotClassification
  ) {

    removeHotspotMarker();

    return;

  }


  const latitude =
    Number(
      environmentPoint.latitude
    );

  const longitude =
    Number(
      environmentPoint.longitude
    );


  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {

    removeHotspotMarker();

    return;

  }


  // ====================================================
  // STATUS COLOUR
  // ====================================================

  let hotspotColor =
    "#d8c47c";


  if (
    hotspotClassification.level ===
    "hotspot"
  ) {

    hotspotColor =
      "#e17862";

  } else if (
    hotspotClassification.level ===
    "improvement"
  ) {

    hotspotColor =
      "#7ecb8d";

  }


  // ====================================================
  // SEVERITY SIZE
  // ====================================================

  let coreRadius =
    6;


  if (
    hotspotSeverity?.level ===
    "low"
  ) {

    coreRadius =
      7;

  } else if (
    hotspotSeverity?.level ===
    "moderate"
  ) {

    coreRadius =
      9;

  } else if (
    hotspotSeverity?.level ===
    "high"
  ) {

    coreRadius =
      11;

  }


  const hotspotGeoJson = {

    type:
      "FeatureCollection",

    features: [

      {
        type:
          "Feature",

        properties: {
          status:
            hotspotClassification.label,

          severity:
            hotspotSeverity?.label || ""
        },

        geometry: {
          type:
            "Point",

          coordinates: [
            longitude,
            latitude
          ]
        }
      }

    ]

  };


  // ====================================================
  // SOURCE
  // ====================================================

  const existingSource =
    map.getSource(sourceId);


  if (existingSource) {

    existingSource.setData(
      hotspotGeoJson
    );

  } else {

    map.addSource(
      sourceId,
      {
        type:
          "geojson",

        data:
          hotspotGeoJson
      }
    );

  }


  // ====================================================
  // OUTER HALO
  // ====================================================

  if (
    !map.getLayer(
      haloLayerId
    )
  ) {

    map.addLayer({

      id:
        haloLayerId,

      type:
        "circle",

      source:
        sourceId,

      paint: {

        "circle-radius":
          coreRadius + 7,

        "circle-color":
          hotspotColor,

        "circle-opacity":
          0.22,

        "circle-blur":
          0.35

      }

    });

  } else {

    map.setPaintProperty(
      haloLayerId,
      "circle-radius",
      coreRadius + 7
    );

    map.setPaintProperty(
      haloLayerId,
      "circle-color",
      hotspotColor
    );

  }


  // ====================================================
  // INNER MARKER
  // ====================================================

  if (
    !map.getLayer(
      coreLayerId
    )
  ) {

    map.addLayer({

      id:
        coreLayerId,

      type:
        "circle",

      source:
        sourceId,

      paint: {

        "circle-radius":
          coreRadius,

        "circle-color":
          hotspotColor,

        "circle-opacity":
          0.95,

        "circle-stroke-color":
          "#ffffff",

        "circle-stroke-width":
          2

      }

    });

  } else {

    map.setPaintProperty(
      coreLayerId,
      "circle-radius",
      coreRadius
    );

    map.setPaintProperty(
      coreLayerId,
      "circle-color",
      hotspotColor
    );

  }


}, [
  hotspotMode,

  environmentPoint?.latitude,
  environmentPoint?.longitude,

  hotspotClassification?.level,
  hotspotClassification?.label,

  hotspotSeverity?.level,
  hotspotSeverity?.label
]);

// ======================================================
// TRUE PIXEL-LEVEL CHANGE HOTSPOT SURFACE
// ======================================================

useEffect(() => {

  const map =
    mapRef.current;


  if (
    !map ||
    !mapReadyRef.current
  ) {
    return;
  }


  const sourceId =
    "pixel-hotspot-raster";


  const layerId =
    "pixel-hotspot-raster-layer";


  // ====================================================
  // REMOVE EXISTING SURFACE
  // ====================================================

  const removeRaster = () => {

    if (
      map.getLayer(layerId)
    ) {

      map.removeLayer(
        layerId
      );

    }


    if (
      map.getSource(sourceId)
    ) {

      map.removeSource(
        sourceId
      );

    }

  };


  // ====================================================
  // HIDE WHEN HOTSPOT MODE IS OFF
  // ====================================================

  if (
    !hotspotMode ||
    !hotspotRasterData ||
    hotspotRasterData.status !== "ok"
  ) {

    removeRaster();

    return;

  }


  const rasterPath =
    hotspotRasterData.raster_path;


  if (!rasterPath) {

    removeRaster();

    return;

  }


  // ====================================================
// FILTER-AWARE RASTER COLOUR MAP
// ====================================================

const transparent =
  [0, 0, 0, 0];


const rasterColors = {

  0:
    transparent,

  1:
    [179, 59, 46, 255],

  2:
    [225, 120, 98, 255],

  3:
    [240, 165, 143, 255],

  4:
    [216, 196, 124, 255],

  5:
    [168, 217, 168, 255],

  6:
    [126, 203, 141, 255],

  7:
    [63, 155, 95, 255]

};


// ====================================================
// HOTSPOTS ONLY
// Show classes 1, 2, 3
// ====================================================

if (
  hotspotDisplayFilter === "hotspots"
) {

  rasterColors[4] =
    transparent;

  rasterColors[5] =
    transparent;

  rasterColors[6] =
    transparent;

  rasterColors[7] =
    transparent;

}


// ====================================================
// MODERATE + HIGH
//
// Hotspot:
// 1 = High
// 2 = Moderate
//
// Improvement:
// 6 = Moderate
// 7 = High
// ====================================================

if (
  hotspotDisplayFilter ===
  "moderate-high"
) {

  rasterColors[3] =
    transparent;

  rasterColors[4] =
    transparent;

  rasterColors[5] =
    transparent;

}


// ====================================================
// HIGH CHANGE ONLY
//
// 1 = High hotspot
// 7 = High improvement
// ====================================================

if (
  hotspotDisplayFilter === "high"
) {

  rasterColors[2] =
    transparent;

  rasterColors[3] =
    transparent;

  rasterColors[4] =
    transparent;

  rasterColors[5] =
    transparent;

  rasterColors[6] =
    transparent;

}


const colorMap =
  JSON.stringify(
    rasterColors
  );


  // ====================================================
  // TITILER TILE URL
  // ====================================================

  const tileUrl =

    `${TITILER_BASE_URL}` +

    "/cog/tiles/WebMercatorQuad" +

    "/{z}/{x}/{y}.png" +

    `?url=${encodeURIComponent(rasterPath)}` +

    "&bidx=1" +

    "&resampling=nearest" +

    `&colormap=${encodeURIComponent(colorMap)}`;


  // Remove old version before rebuilding.
  // This allows year / metric changes to refresh cleanly.

  removeRaster();


  // ====================================================
// RASTER SOURCE WITH GEOGRAPHIC BOUNDS
// ====================================================

const rasterSource = {

  type:
    "raster",

  tiles: [
    tileUrl
  ],

  tileSize:
    256,

  bounds:
    BSI_BOUNDS

};


map.addSource(
  sourceId,
  rasterSource
);


  // ====================================================
  // ADD RASTER LAYER
  // ====================================================

  const layerDefinition = {

    id:
      layerId,

    type:
      "raster",

    source:
      sourceId,

    paint: {

      "raster-opacity":
        0.72,

      "raster-resampling":
        "nearest"

    }

  };


  // Put raster underneath the screening points.

  if (
    map.getLayer(
      "whole-area-hotspot-grid-layer"
    )
  ) {

    map.addLayer(
      layerDefinition,
      "whole-area-hotspot-grid-layer"
    );

  } else {

    map.addLayer(
      layerDefinition
    );

  }


  // ====================================================
  // CLEANUP
  // ====================================================

  return () => {

    removeRaster();

  };


}, [
  hotspotMode,
  hotspotRasterData,
  hotspotDisplayFilter,
  hotspotGridData
]);

// ======================================================
// WHOLE-AREA CHANGE HOTSPOT GRID
// ======================================================

useEffect(() => {

  const map =
    mapRef.current;


  if (
    !map ||
    !mapReadyRef.current
  ) {
    return;
  }


  const sourceId =
    "whole-area-hotspot-grid";

  const layerId =
    "whole-area-hotspot-grid-layer";


  const removeGrid = () => {

    if (
      map.getLayer(layerId)
    ) {
      map.removeLayer(layerId);
    }


    if (
      map.getSource(sourceId)
    ) {
      map.removeSource(sourceId);
    }

  };


  if (
    !hotspotMode ||
    !hotspotGridData ||
    hotspotGridData.status !== "ok"
  ) {

    removeGrid();

    return;

  }


  const geoJson = {

    type:
      "FeatureCollection",

    features:
      hotspotGridData.features || []

  };


  const source =
    map.getSource(sourceId);


  if (source) {

    source.setData(
      geoJson
    );

  } else {

    map.addSource(
      sourceId,
      {
        type:
          "geojson",

        data:
          geoJson
      }
    );

  }


  if (
    !map.getLayer(layerId)
  ) {

    map.addLayer({

      id:
        layerId,

      type:
        "circle",

      source:
        sourceId,

      paint: {

        "circle-color": [
          "match",
          ["get", "change_status"],

          "hotspot",
          "#e17862",

          "improvement",
          "#7ecb8d",

          "stable",
          "#d8c47c",

          "#999999"
        ],


        "circle-radius": [
          "match",
          ["get", "severity"],

          "high",
          9,

          "moderate",
          7,

          "low",
          5,

          "none",
          2.5,

          3
        ],


        "circle-opacity": [
          "match",
          ["get", "change_status"],

          "stable",
          0.28,

          0.78
        ],


        "circle-stroke-color":
          "rgba(255,255,255,0.55)",


        "circle-stroke-width": [
          "match",
          ["get", "severity"],

          "high",
          1.5,

          "moderate",
          1,

          0.5
        ]

      }

    });

  }


}, [
  hotspotMode,
  hotspotGridData
]);

// ======================================================
// WHOLE-AREA HOTSPOT DISPLAY FILTER
// ======================================================

useEffect(() => {

  const map =
    mapRef.current;


  const layerId =
    "whole-area-hotspot-grid-layer";


  if (
    !map ||
    !mapReadyRef.current
  ) {
    return;
  }


  if (
    !map.getLayer(layerId)
  ) {
    return;
  }


  // ====================================================
  // ALL POINTS
  // ====================================================

  if (
    hotspotDisplayFilter === "all"
  ) {

    map.setFilter(
      layerId,
      null
    );

    return;

  }


  // ====================================================
  // HOTSPOTS ONLY
  // ====================================================

  if (
    hotspotDisplayFilter === "hotspots"
  ) {

    map.setFilter(
      layerId,
      [
        "==",
        ["get", "change_status"],
        "hotspot"
      ]
    );

    return;

  }


  // ====================================================
  // MODERATE + HIGH CHANGE
  // ====================================================

  if (
    hotspotDisplayFilter === "moderate-high"
  ) {

    map.setFilter(
      layerId,
      [
        "in",
        ["get", "severity"],
        ["literal", [
          "moderate",
          "high"
        ]]
      ]
    );

    return;

  }


  // ====================================================
  // HIGH CHANGE ONLY
  // ====================================================

  if (
    hotspotDisplayFilter === "high"
  ) {

    map.setFilter(
      layerId,
      [
        "==",
        ["get", "severity"],
        "high"
      ]
    );

    return;

  }


}, [
  hotspotDisplayFilter,
  hotspotGridData,
  hotspotMode
]);

// ======================================================
// WHOLE-AREA HOTSPOT POINT INSPECTOR
// ======================================================

useEffect(() => {

  const map =
    mapRef.current;

  const layerId =
    "whole-area-hotspot-grid-layer";


  if (
    !map ||
    !mapReadyRef.current ||
    !hotspotMode ||
    !hotspotGridData
  ) {
    return;
  }


  if (
    !map.getLayer(layerId)
  ) {
    return;
  }


  let hotspotPopup =
    null;


  const handleHotspotClick = (
    event
  ) => {

    const feature =
      event.features?.[0];


    if (!feature) {
      return;
    }


    const properties =
      feature.properties || {};


    const coordinates =
      feature.geometry?.coordinates;


    if (
      !Array.isArray(coordinates) ||
      coordinates.length < 2
    ) {
      return;
    }


    const status =
      properties.change_status;


    let statusLabel =
      "Stable";


    if (
      status === "hotspot"
    ) {

      statusLabel =
        "Environmental Hotspot";

    } else if (
      status === "improvement"
    ) {

      statusLabel =
        "Environmental Improvement";

    }


    const baselineValue =
      properties.baseline_value ?? "—";


    const selectedValue =
      properties.selected_value ?? "—";


    const change =
      Number(
        properties.change
      );


    const changeText =
      Number.isFinite(change)
        ? (
            change > 0
              ? `+${change}`
              : `${change}`
          )
        : "—";


    const severity =
      properties.severity
        ? (
            properties.severity
              .charAt(0)
              .toUpperCase()
            +
            properties.severity
              .slice(1)
          )
        : "—";


    if (hotspotPopup) {

      hotspotPopup.remove();

    }


    hotspotPopup =
  new maplibregl.Popup({

    closeButton:
      true,

    closeOnClick:
      true,

    offset:
      12,

    maxWidth:
      "240px",

    className:
      "hotspot-map-popup"

  })

        .setLngLat(
          coordinates
        )

        .setHTML(`

          <div class="hotspot-popup">

            <div class="hotspot-popup-kicker">
              CHANGE HOTSPOT
            </div>

            <div class="hotspot-popup-title">
              ${statusLabel}
            </div>

            <div class="hotspot-popup-meta">
              ${String(properties.metric || "").toUpperCase()}
              ·
              ${properties.baseline_year}
              →
              ${properties.year}
            </div>


            <div class="hotspot-popup-grid">

              <div>
                <span>
                  BASELINE
                </span>

                <strong>
                  ${baselineValue}
                </strong>
              </div>


              <div>
                <span>
                  SELECTED
                </span>

                <strong>
                  ${selectedValue}
                </strong>
              </div>


              <div>
                <span>
                  CHANGE
                </span>

                <strong>
                  ${changeText}
                </strong>
              </div>

            </div>


            <div class="hotspot-popup-row">

              <span>
                STATUS
              </span>

              <strong>
                ${statusLabel}
              </strong>

            </div>


            <div class="hotspot-popup-row">

              <span>
                SEVERITY
              </span>

              <strong>
                ${severity}
              </strong>

            </div>


            <div class="hotspot-popup-location">

              ${Number(
                coordinates[1]
              ).toFixed(4)},
              ${Number(
                coordinates[0]
              ).toFixed(4)}

            </div>

          </div>

        `)

        .addTo(map);

  };


  const handleMouseEnter = () => {

    map.getCanvas().style.cursor =
      "pointer";

  };


  const handleMouseLeave = () => {

    map.getCanvas().style.cursor =
      "";

  };


  map.on(
    "click",
    layerId,
    handleHotspotClick
  );


  map.on(
    "mouseenter",
    layerId,
    handleMouseEnter
  );


  map.on(
    "mouseleave",
    layerId,
    handleMouseLeave
  );


  return () => {

    map.off(
      "click",
      layerId,
      handleHotspotClick
    );


    map.off(
      "mouseenter",
      layerId,
      handleMouseEnter
    );


    map.off(
      "mouseleave",
      layerId,
      handleMouseLeave
    );


    if (hotspotPopup) {

      hotspotPopup.remove();

    }

  };


}, [
  hotspotMode,
  hotspotGridData
]);

  // ======================================================
  // MAP CONTAINER
  // ======================================================

  return (
    <div
      ref={mapContainer}
      className="map-container"
    />
  );
}