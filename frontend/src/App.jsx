import { useState, useEffect, useRef } from "react";
import "./App.css";
import MapView from "./MapView";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8001";

const TITILER_BASE_URL =
  import.meta.env.VITE_TITILER_BASE_URL || "http://127.0.0.1:8000";

const PG_TILESERV_BASE_URL =
  import.meta.env.VITE_PG_TILESERV_BASE_URL || "http://127.0.0.1:7800";

const years = [2000, 2005, 2010, 2015, 2020, 2025];

function getFeatureMeta(feature) {

  const p =
    feature.properties || {};

  const meta = {

    "road-network-layer": {
  category: "TRANSPORTATION · ROAD",
  title:
    p.name ||
    p.ref ||
    "Road Segment",
  subtitle:
    p.fclass
      ? `${p.fclass} road`
      : "Road Network",
  accent: "#f59e0b"
},

"railway-casing": {
  category: "TRANSPORTATION · RAILWAY",
  title:
    p.name ||
    "Railway Segment",
  subtitle:
    "Railway Network",
  accent: "#9ca3af"
},

"expired-mining-lease-fill": {
  category: "MINING · EXPIRED LEASE",
  title:
    p.mine_name ||
    "Expired Mining Lease",
  subtitle:
    p.mineral_na ||
    "Lease Area",
  accent: "#ff8c42"
},

"present-mining-lease-fill": {
  category: "MINING · PRESENT LEASE",
  title:
    p.mine_name ||
    "Present Mining Lease",
  subtitle:
    p.mineral_na ||
    "Active Lease Area",
  accent: "#00e676"
},

"watershed-fill": {
  category: "WATER ENVIRONMENT",
  title:
    p.hybas_id
      ? `Watershed ${p.hybas_id}`
      : "Watershed",
  subtitle:
    p.order !== undefined
      ? `Hydrological Order ${p.order}`
      : "Sub-basin",
  accent: "#3182bd"
},

"geology-fill": {
  category: "GEOLOGY",
  title:
    "Geological Unit",
  subtitle:
    p.age ||
    "Geology",
  accent: "#bf812d"
},

"geomorphology-fill": {
  category: "GEOMORPHOLOGY",
  title:
    p.legend_sho ||
    "Geomorphology Unit",
  subtitle:
    p.descriptio ||
    "Landform Unit",
  accent: "#78a85a"
},

"lineament-layer": {
  category: "GEOLOGY · STRUCTURE",
  title:
    p.l2descript ||
    "Lineament",
  subtitle:
    "Structural Feature",
  accent: "#e91e63"
},

"drainage-layer": {
  category: "WATER ENVIRONMENT · DRAINAGE",
  title:
    p.riv_ord !== undefined
      ? `Order ${p.riv_ord} Drainage`
      : "Drainage Segment",
  subtitle:
    "Drainage Network",
  accent: "#2196f3"
},

"mining-fill": {
  category: "MINING",
  title:
    "Mining Area",
  subtitle:
    "Historical Mining Extent",
  accent: "#d44ca4"
}

  };


  return (
  meta[feature.layerId] || {
    category: "MAP FEATURE",
    title: "Selected Feature",
    subtitle: "",
    accent: "#8fa96b"
  }
);
}

function getFeatureFields(feature) {

  const p =
    feature.properties || {};

  const fieldsByLayer = {

    "road-network-layer": [
  ["Road Class", p.fclass],
  ["Road Name", p.name],
  ["Route", p.ref],

  ["One Way", p.oneway],

  [
    "Max Speed",
    p.maxspeed && Number(p.maxspeed) > 0
      ? `${p.maxspeed} km/h`
      : null
  ],

  [
    "Bridge",
    p.bridge === "T"
      ? "Yes"
      : p.bridge === "F"
        ? "No"
        : p.bridge
  ],

  [
    "Tunnel",
    p.tunnel === "T"
      ? "Yes"
      : p.tunnel === "F"
        ? "No"
        : p.tunnel
  ]
],

    "railway-casing": [
  ["Railway Type", p.fclass],
  ["Name", p.name],

  [
    "Bridge",
    p.bridge === "T"
      ? "Yes"
      : p.bridge === "F"
        ? "No"
        : p.bridge
  ],

  [
    "Tunnel",
    p.tunnel === "T"
      ? "Yes"
      : p.tunnel === "F"
        ? "No"
        : p.tunnel
  ]
],

    "expired-mining-lease-fill": [
      ["Mine Name", p.mine_name],
      ["Mine Code", p.mine_code],
      ["Mineral", p.mineral_na],
      [
  "Lease Area",
  p.lease_area != null
    ? `${Number(p.lease_area).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })} ha`
    : "-"
],
      ["Lease Holder", p.name_of_le],
      ["District", p.district],
      ["Taluka", p.taluka],
      ["Village", p.village_na]
    ],

    "present-mining-lease-fill": [
  ["Mine Name", p.mine_name],
  ["Mine Code", p.mine_code],
  ["Mineral", p.mineral_na],
  ["Lease Holder", p.name_of_le],
  [
  "Lease Area",
  p.lease_area != null
    ? `${Number(p.lease_area).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })} ha`
    : "-"
],
  ["Survey Number", p.survey_num],
  ["End Use", p.end_use],
  ["Mineral Type", p.type_miner],
  ["Mode of Grant", p.mode_of_gr],
  ["District", p.district],
  ["Taluka", p.taluka],
  ["Village", p.village_na],
  ["State", p.state],
  ["IBM Registration", p.ibm_regist],
  ["PSU / Private", p.psu_privat],
  ["Mining Method", p.method_of_]
],

    "watershed-fill": [
      ["HydroBASINS ID", p.hybas_id],
      ["PFAF ID", p.pfaf_id],
      ["Sub Area", p.sub_area],
      ["Upstream Area", p.up_area],
      ["Order", p.order],
      ["Next Downstream", p.next_down]
    ],

    "geology-fill": [
      ["Age", p.age]
    ],

    "geomorphology-fill": [
      ["Landform", p.legend_sho],
      ["Description", p.descriptio]
    ],

    "lineament-layer": [
      ["Type", p.l2descript]
    ],

    "drainage-layer": [
      ["River Order", p.riv_ord],
      ["Length (km)", p.length_km]
    ]
  };

  const fields =
    fieldsByLayer[
      feature.layerId
    ] || [];

  return fields.filter(
    ([, value]) =>
      value !== null &&
      value !== undefined &&
      value !== ""
  );
}

function getSearchCategoryLabel(
  category
) {

  const labels = {

    road:
      "Road",

    railway:
      "Railway",

    present_mining_lease:
      "Present Mining Lease",

    expired_mining_lease:
      "Expired Mining Lease",

    taluk:
      "Taluk",

    watershed:
      "Watershed"

  };

  return (
    labels[category] ||
    "Feature"
  );
}

const DEFAULT_ENV_POINT = {
  latitude: 15.171959704548176,
  longitude: 76.41946871647215
};

function riskLevelFromScore(score) {

  if (!Number.isFinite(score)) {
    return {
      label: "Unavailable",
      level: "unknown"
    };
  }

  if (score >= 3.25) {
    return {
      label: "Very High",
      level: "very-high"
    };
  }

  if (score >= 2.25) {
    return {
      label: "High",
      level: "high"
    };
  }

  if (score >= 1.25) {
    return {
      label: "Moderate",
      level: "moderate"
    };
  }

  if (score >= 0.5) {
    return {
      label: "Low",
      level: "low"
    };
  }

  return {
    label: "Very Low",
    level: "very-low"
  };
}


// ======================================================
// STUDY AREA CHECK
// With no mapped raster value at the point there is nothing
// to base a risk on, so distance to mines/drainage alone
// must not produce a score
// ======================================================

const NO_MAPPED_DATA_LABEL =
  "Outside study area / no data";


function hasMappedData(spatialSample) {

  return Object.values(
    spatialSample?.rasters || {}
  ).some(
    (raster) =>
      raster?.available
  );
}


function averageValidScores(values) {

  const valid =
    values.filter(
      (value) =>
        Number.isFinite(value)
    );

  if (valid.length === 0) {
    return null;
  }

  return (
    valid.reduce(
      (total, value) =>
        total + value,
      0
    ) / valid.length
  );
}

// ======================================================
// RASTER ALIGNMENT TEXT FOR THE DATA INFO PANEL
// check: null while loading, { error: true }, or { data }
// ======================================================

function describeAlignment(check) {

  const same = (text) => ({
    crs: text,
    resolution: text,
    alignment: text,
    status: text
  });

  if (!check) {
    return same("Checking…");
  }

  const data = check.data;

  if (check.error || !data) {
    return same("Check unavailable");
  }

  const rasters =
    [data.baseline, data.selected];

  if (
    data.status !== "ok" ||
    rasters.some((raster) => !raster?.available)
  ) {
    return {
      ...same("Check unavailable"),
      status: "Source raster missing"
    };
  }

  const describeCrs = ({ crs }) =>
    crs === "EPSG:32643"
      ? "EPSG:32643 — WGS 84 / UTM Zone 43N"
      : crs;

  const describePixel = ({ crs, transform }) => {

    const width =
      Math.abs(transform[0]);

    const height =
      Math.abs(transform[4]);

    // WGS 84 / UTM zones are in metres
    if (!/^EPSG:32[67]\d\d$/.test(crs)) {
      return `${width} × ${height} (CRS units)`;
    }

    return width.toFixed(2) === height.toFixed(2)
      ? `${width.toFixed(2)} m`
      : `${width.toFixed(2)} × ${height.toFixed(2)} m`;

  };

  // One value when both rasters agree, otherwise both
  const compare = (describe) =>
    [...new Set(rasters.map(describe))]
      .join(" / ");

  const failedChecks =
    Object.entries(data.checks || {})
      .filter(([, passed]) => !passed)
      .map(([name]) => name);

  return {
    crs: compare(describeCrs),
    resolution: compare(describePixel),
    alignment:
      data.aligned === true
        ? "Validated — source grids match"
        : `Not aligned (${failedChecks.join(", ") || "grids differ"})`,
    status:
      data.aligned === true
        ? "Ready"
        : "Not ready — alignment needed"
  };

}

function calculateHistoricalGisRisk(
  spatialSample,
  environmentContext
) {

  const rasters =
    spatialSample?.rasters || {};

  const mapped =
    hasMappedData(spatialSample);

  const ndvi =
    rasters.ndvi || {};

  const bsi =
    rasters.bsi || {};

  const soilErosion =
    rasters.soil_erosion || {};

  const drainageDensity =
    rasters.drainage_density || {};

  const airPollution =
    rasters.air_pollution || {};

  const apsi =
    rasters.apsi || {};

  const vegetationLoss =
    rasters.vegetation_loss || {};


  const mineDistance =
    environmentContext
      ?.nearest_mine
      ?.distance_km != null
      ? Number(
          environmentContext
            .nearest_mine
            .distance_km
        )
      : NaN;


  const drainageDistance =
    environmentContext
      ?.nearest_drainage
      ?.distance_km != null
      ? Number(
          environmentContext
            .nearest_drainage
            .distance_km
        )
      : NaN;


  // ====================================================
  // AIR
  // ====================================================

  const airPollutionRisk =
    airPollution.available &&
    Number.isFinite(
      Number(airPollution.value)
    )
      ? Math.max(
          0,
          Math.min(
            4,
            Number(airPollution.value) - 1
          )
        )
      : null;


  const apsiRisk =
    apsi.available &&
    Number.isFinite(
      Number(apsi.value)
    )
      ? Math.max(
          0,
          Math.min(
            4,
            Number(apsi.value) - 1
          )
        )
      : null;


  const airRiskScore =
    averageValidScores([
      airPollutionRisk,
      apsiRisk
    ]);


  // ====================================================
  // VEGETATION
  // ====================================================

  let ndviRisk = null;

  if (
    ndvi.available &&
    Number.isFinite(
      Number(ndvi.value)
    )
  ) {

    ndviRisk =
      Math.max(
        0,
        Math.min(
          4,
          5 - Number(ndvi.value)
        )
      );

  }


  let vegetationLossRisk = null;

  if (
    vegetationLoss.available &&
    Number.isFinite(
      Number(vegetationLoss.value)
    )
  ) {

    const value =
      Number(
        vegetationLoss.value
      );

    if (value === 1) {
      vegetationLossRisk = 4;

    } else if (value === 2) {
      vegetationLossRisk = 3;

    } else if (value === 3) {
      vegetationLossRisk = 1;

    } else if (
      value === 4 ||
      value === 5
    ) {
      vegetationLossRisk = 0;
    }

  }


  const vegetationRiskScore =
    averageValidScores([
      ndviRisk,
      vegetationLossRisk
    ]);


  // ====================================================
  // SOIL / LAND
  // ====================================================

  const bsiRisk =
    bsi.available &&
    Number.isFinite(
      Number(bsi.value)
    )
      ? Math.max(
          0,
          Math.min(
            4,
            Number(bsi.value) - 1
          )
        )
      : null;


  const soilErosionRisk =
    soilErosion.available &&
    Number.isFinite(
      Number(soilErosion.value)
    )
      ? Math.max(
          0,
          Math.min(
            4,
            Number(soilErosion.value) - 1
          )
        )
      : null;


  const soilRiskScore =
    averageValidScores([
      bsiRisk,
      soilErosionRisk
    ]);


  // ====================================================
  // WATER
  // ====================================================

  const drainageDensityRisk =
    drainageDensity.available &&
    Number.isFinite(
      Number(drainageDensity.value)
    )
      ? Math.max(
          0,
          Math.min(
            4,
            Number(drainageDensity.value) - 1
          )
        )
      : null;


  let drainageProximityRisk = null;

  if (
    mapped &&
    Number.isFinite(
      drainageDistance
    )
  ) {

    if (drainageDistance <= 0.5) {
      drainageProximityRisk = 4;

    } else if (
      drainageDistance <= 1
    ) {
      drainageProximityRisk = 3;

    } else if (
      drainageDistance <= 3
    ) {
      drainageProximityRisk = 2;

    } else if (
      drainageDistance <= 5
    ) {
      drainageProximityRisk = 1;

    } else {
      drainageProximityRisk = 0;
    }

  }


  const waterRiskScore =
    averageValidScores([
      drainageDensityRisk,
      drainageProximityRisk
    ]);


  // ====================================================
  // MINING
  // ====================================================

  let miningRiskScore = null;

  if (
    mapped &&
    Number.isFinite(
      mineDistance
    )
  ) {

    if (mineDistance <= 1) {
      miningRiskScore = 4;

    } else if (
      mineDistance <= 3
    ) {
      miningRiskScore = 3;

    } else if (
      mineDistance <= 5
    ) {
      miningRiskScore = 2;

    } else if (
      mineDistance <= 10
    ) {
      miningRiskScore = 1;

    } else {
      miningRiskScore = 0;
    }

  }


  // ====================================================
  // OVERALL GIS RISK
  // ====================================================

  const components = [

    {
      score: airRiskScore,
      weight: 0.25
    },

    {
      score: vegetationRiskScore,
      weight: 0.20
    },

    {
      score: soilRiskScore,
      weight: 0.20
    },

    {
      score: waterRiskScore,
      weight: 0.15
    },

    {
      score: miningRiskScore,
      weight: 0.20
    }

  ].filter(
    (item) =>
      Number.isFinite(item.score)
  );


  const totalWeight =
    components.reduce(
      (total, item) =>
        total + item.weight,
      0
    );


  const score =
    totalWeight > 0
      ? components.reduce(
          (total, item) =>
            total +
            (
              item.score *
              item.weight
            ),
          0
        ) / totalWeight
      : null;


  const risk =
    riskLevelFromScore(
      score
    );


  return {

  year:
    spatialSample?.year,

  score,

  percent:
    Number.isFinite(score)
      ? Math.round(
          (score / 4) * 100
        )
      : null,

  label:
    mapped
      ? risk.label
      : "No data",

  level:
    risk.level,

  domains: {

    air:
      airRiskScore,

    vegetation:
      vegetationRiskScore,

    soil:
      soilRiskScore,

    water:
      waterRiskScore,

    mining:
      miningRiskScore

  }

};

}

function buildSituationAssessment(
  environmentData,
  environmentContext,
  spatialSample
) {
  if (!environmentData) {
    return null;
  }

  const air =
    environmentData.air_quality || {};

  const weather =
    environmentData.weather || {};

  const mine =
    environmentContext?.nearest_mine || {};
  
  const nearestDrainage =
  environmentContext?.nearest_drainage || {};

const drainageDistance =
  Number(
    nearestDrainage.distance_km
  );

const drainageOrder =
  Number(
    nearestDrainage.order
  );

  const rasters =
  spatialSample?.rasters || {};

const mapped =
  hasMappedData(spatialSample);

// Sample loaded, but nothing is mapped here
const outsideStudyArea =
  Boolean(spatialSample) &&
  !mapped;

const lst =
  rasters.lst || {};

const ndvi =
  rasters.ndvi || {};

const bsi =
  rasters.bsi || {};

const soilErosion =
  rasters.soil_erosion || {};

const drainageDensity =
  rasters.drainage_density || {};

const airPollution =
  rasters.air_pollution || {};

const apsi =
  rasters.apsi || {};

const vegetationLoss =
  rasters.vegetation_loss || {};

const aqi =
    Number(air.us_aqi);

  const pm25 =
    Number(air.pm2_5);

  const pm10 =
    Number(air.pm10);

  const precipitation =
    Number(weather.precipitation);

  const windSpeed =
    Number(weather.wind_speed);

  const mineDistance =
    Number(mine.distance_km);

// ======================================================
// DOMAIN RISK SCORES
// Scale: 0 = very low → 4 = very high
// ======================================================


// ------------------------------------------------------
// AIR RISK
// ------------------------------------------------------

let aqiRisk = null;

if (Number.isFinite(aqi)) {

  if (aqi <= 50) {
    aqiRisk = 0;
  } else if (aqi <= 100) {
    aqiRisk = 1;
  } else if (aqi <= 150) {
    aqiRisk = 2;
  } else if (aqi <= 200) {
    aqiRisk = 3;
  } else {
    aqiRisk = 4;
  }

}


let pm25Risk = null;

if (Number.isFinite(pm25)) {

  if (pm25 <= 12) {
    pm25Risk = 0;
  } else if (pm25 <= 35.4) {
    pm25Risk = 1;
  } else if (pm25 <= 55.4) {
    pm25Risk = 2;
  } else if (pm25 <= 150.4) {
    pm25Risk = 3;
  } else {
    pm25Risk = 4;
  }

}

let pm10Risk = null;

if (Number.isFinite(pm10)) {

  if (pm10 <= 54) {

    pm10Risk = 0;

  } else if (pm10 <= 154) {

    pm10Risk = 1;

  } else if (pm10 <= 254) {

    pm10Risk = 2;

  } else if (pm10 <= 354) {

    pm10Risk = 3;

  } else {

    pm10Risk = 4;

  }

}

const airPollutionRisk =
  airPollution.available &&
  Number.isFinite(
    Number(airPollution.value)
  )
    ? Math.max(
        0,
        Math.min(
          4,
          Number(airPollution.value) - 1
        )
      )
    : null;

const apsiRisk =
  apsi.available &&
  Number.isFinite(
    Number(apsi.value)
  )
    ? Math.max(
        0,
        Math.min(
          4,
          Number(apsi.value) - 1
        )
      )
    : null;


const currentAirRisk =
  Number.isFinite(aqiRisk)
    ? aqiRisk
    : averageValidScores([
        pm25Risk,
        pm10Risk
      ]);


const airRiskScore =
  averageValidScores([
    airPollutionRisk,
    apsiRisk
  ]);

const airRisk =
  riskLevelFromScore(
    airRiskScore
  );


// ------------------------------------------------------
// VEGETATION RISK
// Lower NDVI class = higher vegetation stress
// ------------------------------------------------------

let ndviRisk = null;

if (
  ndvi.available &&
  Number.isFinite(
    Number(ndvi.value)
  )
) {

  const ndviClass =
    Number(ndvi.value);

  ndviRisk =
    Math.max(
      0,
      Math.min(
        4,
        5 - ndviClass
      )
    );

}

let vegetationLossRisk = null;

if (
  vegetationLoss.available &&
  Number.isFinite(
    Number(vegetationLoss.value)
  )
) {

  const vegetationLossClass =
    Number(
      vegetationLoss.value
    );


  if (vegetationLossClass === 1) {

    // Severe vegetation loss
    vegetationLossRisk = 4;

  } else if (
    vegetationLossClass === 2
  ) {

    // Moderate vegetation loss
    vegetationLossRisk = 3;

  } else if (
    vegetationLossClass === 3
  ) {

    // Stable
    vegetationLossRisk = 1;

  } else if (
    vegetationLossClass === 4
  ) {

    // Moderate vegetation gain
    vegetationLossRisk = 0;

  } else if (
    vegetationLossClass === 5
  ) {

    // High vegetation gain
    vegetationLossRisk = 0;

  }

}

const vegetationRiskScore =
  averageValidScores([
    ndviRisk,
    vegetationLossRisk
  ]);

const vegetationRisk =
  riskLevelFromScore(
    vegetationRiskScore
  );


// ------------------------------------------------------
// SOIL / LAND RISK
// ------------------------------------------------------

const bsiRisk =
  bsi.available &&
  Number.isFinite(
    Number(bsi.value)
  )
    ? Math.max(
        0,
        Math.min(
          4,
          Number(bsi.value) - 1
        )
      )
    : null;


const soilErosionRisk =
  soilErosion.available &&
  Number.isFinite(
    Number(soilErosion.value)
  )
    ? Math.max(
        0,
        Math.min(
          4,
          Number(soilErosion.value) - 1
        )
      )
    : null;


const soilRiskScore =
  averageValidScores([
    bsiRisk,
    soilErosionRisk
  ]);

const soilRisk =
  riskLevelFromScore(
    soilRiskScore
  );


// ------------------------------------------------------
// WATER SENSITIVITY
// Distance to drainage
// ------------------------------------------------------

const drainageDensityRisk =
  drainageDensity.available &&
  Number.isFinite(
    Number(drainageDensity.value)
  )
    ? Math.max(
        0,
        Math.min(
          4,
          Number(drainageDensity.value) - 1
        )
      )
    : null;

let drainageProximityRisk =
  null;

if (
  mapped &&
  Number.isFinite(
    drainageDistance
  )
) {

  if (drainageDistance <= 0.5) {

    drainageProximityRisk = 4;

  } else if (
    drainageDistance <= 1
  ) {

    drainageProximityRisk = 3;

  } else if (
    drainageDistance <= 3
  ) {

    drainageProximityRisk = 2;

  } else if (
    drainageDistance <= 5
  ) {

    drainageProximityRisk = 1;

  } else {

    drainageProximityRisk = 0;

  }

}


const waterRiskScore =
  averageValidScores([
    drainageDensityRisk,
    drainageProximityRisk
  ]);

const waterRisk =
  riskLevelFromScore(
    waterRiskScore
  );


// ------------------------------------------------------
// MINING PRESSURE
// ------------------------------------------------------

let miningRiskScore =
  null;

if (
  mapped &&
  Number.isFinite(
    mineDistance
  )
) {

  if (mineDistance <= 1) {

    miningRiskScore = 4;

  } else if (
    mineDistance <= 3
  ) {

    miningRiskScore = 3;

  } else if (
    mineDistance <= 5
  ) {

    miningRiskScore = 2;

  } else if (
    mineDistance <= 10
  ) {

    miningRiskScore = 1;

  } else {

    miningRiskScore = 0;

  }

}


const miningRisk =
  riskLevelFromScore(
    miningRiskScore
  );


// ======================================================
// DOMAIN COLLECTION
// ======================================================

const domainRisks = [

  {
    label: "Air Risk",
    riskLabel: airRisk.label,
    level: airRisk.level,
    score: airRiskScore,
    weight: 0.25,

    detail:
  `Air Pollution ${
    airPollution.class_name || "—"
  } · ` +
  `APSI ${
    apsi.class_name || "—"
  }`
  },


  {
    label: "Vegetation Risk",
    riskLabel: vegetationRisk.label,
    level: vegetationRisk.level,
    score: vegetationRiskScore,
    weight: 0.20,

    detail:
      `NDVI ${
        ndvi.class_name || "—"
      } · ` +
      `Change ${
        vegetationLoss.class_name || "—"
      }`
  },


  {
    label: "Soil / Land Risk",
    riskLabel: soilRisk.label,
    level: soilRisk.level,
    score: soilRiskScore,
    weight: 0.20,

    detail:
      `BSI ${
        bsi.class_name || "—"
      } · ` +
      `Erosion ${
        soilErosion.class_name || "—"
      }`
  },


  {
    label: "Water Sensitivity",
    riskLabel: waterRisk.label,
    level: waterRisk.level,
    score: waterRiskScore,
    weight: 0.15,

    detail:
      `Drainage Density ${
        drainageDensity.class_name || "—"
      } · ` +
      `Distance ${
        Number.isFinite(drainageDistance)
          ? `${drainageDistance.toFixed(2)} km`
          : "—"
      }`
  },


  {
    label: "Mining Pressure",
    riskLabel: miningRisk.label,
    level: miningRisk.level,
    score: miningRiskScore,
    weight: 0.20,

    detail:
      Number.isFinite(mineDistance)
        ? `Nearest mine ${mineDistance.toFixed(2)} km`
        : "Mine proximity unavailable"
  }

];

// ======================================================
// OVERALL GIS ENVIRONMENTAL RISK
// ======================================================

const riskComponents = [

  {
    score: airRiskScore,
    weight: 0.25
  },

  {
    score: vegetationRiskScore,
    weight: 0.20
  },

  {
    score: soilRiskScore,
    weight: 0.20
  },

  {
    score: waterRiskScore,
    weight: 0.15
  },

  {
    score: miningRiskScore,
    weight: 0.20
  }

];


const validRiskComponents =
  riskComponents.filter(
    (item) =>
      Number.isFinite(item.score)
  );


const totalRiskWeight =
  validRiskComponents.reduce(
    (total, item) =>
      total + item.weight,
    0
  );


const overallRiskScore =
  totalRiskWeight > 0
    ? (
        validRiskComponents.reduce(
          (total, item) =>
            total +
            (
              item.score *
              item.weight
            ),
          0
        ) /
        totalRiskWeight
      )
    : null;


const overallRisk =
  riskLevelFromScore(
    overallRiskScore
  );


const overallRiskPercent =
  Number.isFinite(
    overallRiskScore
  )
    ? Math.round(
        (
          overallRiskScore /
          4
        ) * 100
      )
    : null;

    // ======================================================
// ASSESSMENT DATA COVERAGE
// ======================================================

const availableDomainCount =
  domainRisks.filter(
    (domain) =>
      Number.isFinite(domain.score)
  ).length;


const totalDomainCount =
  domainRisks.length;


const dataCoveragePercent =
  totalDomainCount > 0
    ? Math.round(
        (
          availableDomainCount /
          totalDomainCount
        ) * 100
      )
    : 0;


let assessmentConfidence =
  "Low";


if (dataCoveragePercent >= 100) {

  assessmentConfidence =
    "High";

} else if (
  dataCoveragePercent >= 60
) {

  assessmentConfidence =
    "Moderate";

}

  let score = 0;

  const indicators = [];
  const reasons = [];


  // ======================================================
  // AIR QUALITY INDEX
  // ======================================================

  let aqiStatus = "Unknown";

  if (Number.isFinite(aqi)) {

    if (aqi <= 50) {

      aqiStatus = "Good";

    } else if (aqi <= 100) {

      aqiStatus = "Moderate";
      score += 1;

    } else if (aqi <= 150) {

      aqiStatus = "Elevated";
      score += 2;

      reasons.push(
        `AQI is ${aqi}, indicating elevated air-quality concern.`
      );

    } else if (aqi <= 200) {

      aqiStatus = "Unhealthy";
      score += 3;

      reasons.push(
        `AQI is ${aqi}, indicating unhealthy air conditions.`
      );

    } else {

      aqiStatus = "Very High";
      score += 4;

      reasons.push(
        `AQI is very high at ${aqi}.`
      );

    }

  }

  indicators.push({
    label: "Air Quality",
    value: aqiStatus
  });


  // ======================================================
  // PM2.5
  // ======================================================

  let pm25Status = "Unknown";

  if (Number.isFinite(pm25)) {

    if (pm25 <= 12) {

      pm25Status = "Low";

    } else if (pm25 <= 35.4) {

      pm25Status = "Elevated";
      score += 1;

    } else {

      pm25Status = "High";
      score += 2;

      reasons.push(
        `PM2.5 is ${pm25} µg/m³.`
      );

    }

  }

  indicators.push({
    label: "PM2.5",
    value: pm25Status
  });


  // ======================================================
  // PM10
  // ======================================================

  let pm10Status = "Unknown";

  if (Number.isFinite(pm10)) {

    if (pm10 <= 54) {

      pm10Status = "Low";

    } else if (pm10 <= 154) {

      pm10Status = "Elevated";
      score += 1;

    } else {

      pm10Status = "High";
      score += 2;

      reasons.push(
        `PM10 is ${pm10} µg/m³.`
      );

    }

  }

  indicators.push({
    label: "PM10",
    value: pm10Status
  });


  // ======================================================
  // MINE PROXIMITY
  // ======================================================

  let mineStatus = "Unknown";

  if (Number.isFinite(mineDistance)) {

    if (mineDistance <= 1) {

      mineStatus = "Very Close";
      score += 2;

      reasons.push(
        `Nearest mining lease is only ${mineDistance.toFixed(
          2
        )} km away.`
      );

    } else if (mineDistance <= 5) {

      mineStatus = "Nearby";
      score += 1;

      reasons.push(
        `Nearest mining lease is ${mineDistance.toFixed(
          2
        )} km away.`
      );

    } else {

      mineStatus = "Low Influence";

    }

  }

  indicators.push({
    label: "Mine Proximity",
    value: mineStatus
  });


  // ======================================================
  // RAINFALL
  // ======================================================

  let rainfallStatus = "Unknown";

  if (Number.isFinite(precipitation)) {

    if (precipitation === 0) {

      rainfallStatus = "None";

    } else if (precipitation < 2.5) {

      rainfallStatus = "Light";

    } else if (precipitation < 7.5) {

      rainfallStatus = "Moderate";

    } else {

      rainfallStatus = "Heavy";

    }

  }

  indicators.push({
    label: "Rainfall",
    value: rainfallStatus
  });


  // ======================================================
  // WIND
  // ======================================================

  let windStatus = "Unknown";

  if (Number.isFinite(windSpeed)) {

    if (windSpeed < 10) {

      windStatus = "Low";

    } else if (windSpeed < 25) {

      windStatus = "Moderate";

    } else {

      windStatus = "Strong";

    }

  }

  indicators.push({
    label: "Wind",
    value: windStatus
  });


  // ======================================================
  // OVERALL SITUATION
  // ======================================================

  let status = "NORMAL";
  let level = "normal";

  if (score >= 7) {

    status = "HIGH";
    level = "high";

  } else if (score >= 4) {

    status = "ATTENTION";
    level = "attention";

  } else if (score >= 2) {

    status = "WATCH";
    level = "watch";

  }


  if (reasons.length === 0) {

    reasons.push(
      "Current conditions do not trigger major platform attention rules."
    );

  }

  // ======================================================
// GIS RASTER CONDITIONS
// ======================================================

const gisIndicators = [

  // ======================================================
  // LAND SURFACE TEMPERATURE
  // ======================================================

  {
    label:
      "Land Surface Temperature",

    value:
      lst.available
        ? String(lst.value)
        : "Unavailable",

    detail:
      lst.available
        ? `Year ${spatialSample?.year}`
        : lst.reason || ""
  },


  // ======================================================
  // VEGETATION
  // ======================================================

  {
    label:
      "Vegetation Condition",

    value:
      ndvi.available
        ? (
            ndvi.class_name ||
            `Class ${ndvi.value}`
          )
        : "Unavailable",

    detail:
      ndvi.available
        ? `NDVI class ${ndvi.value}`
        : ndvi.reason || ""
  },


  {
    label:
      "Vegetation Change",

    value:
      vegetationLoss.available
        ? (
            vegetationLoss.class_name ||
            `Class ${vegetationLoss.value}`
          )
        : "Unavailable",

    detail:
      vegetationLoss.available
        ? (
            vegetationLoss.period ||
            "2000-2025"
          )
        : vegetationLoss.reason || ""
  },


  // ======================================================
  // SOIL / LAND
  // ======================================================

  {
    label:
      "Bare Soil Condition",

    value:
      bsi.available
        ? (
            bsi.class_name ||
            `Class ${bsi.value}`
          )
        : "Unavailable",

    detail:
      bsi.available
        ? `BSI class ${bsi.value}`
        : bsi.reason || ""
  },


  {
    label:
      "Soil Erosion",

    value:
      soilErosion.available
        ? (
            soilErosion.class_name ||
            `Class ${soilErosion.value}`
          )
        : "Unavailable",

    detail:
      soilErosion.available
        ? `Class ${soilErosion.value}`
        : soilErosion.reason || ""
  },


  // ======================================================
  // WATER
  // ======================================================

  {
    label:
      "Drainage Density",

    value:
      drainageDensity.available
        ? (
            drainageDensity.class_name ||
            `Class ${drainageDensity.value}`
          )
        : "Unavailable",

    detail:
      drainageDensity.available
        ? `Raster class ${drainageDensity.value}`
        : drainageDensity.reason || ""
  },

  {
  label:
    "Distance to Drainage",

  value:
    Number.isFinite(
      drainageDistance
    )
      ? `${drainageDistance.toFixed(3)} km`
      : "Unavailable",

  detail:
    Number.isFinite(
      drainageOrder
    )
      ? `Drainage order ${drainageOrder}`
      : ""
},


  // ======================================================
  // AIR
  // ======================================================

  {
    label:
      "Air Pollution",

    value:
      airPollution.available
        ? (
            airPollution.class_name ||
            `Class ${airPollution.value}`
          )
        : "Unavailable",

    detail:
      airPollution.available
        ? `Raster class ${airPollution.value}`
        : airPollution.reason || ""
  },


  {
    label:
      "APSI",

    value:
      apsi.available
        ? (
            apsi.class_name ||
            `Class ${apsi.value}`
          )
        : "Unavailable",

    detail:
      apsi.available
        ? `APSI class ${apsi.value}`
        : apsi.reason || ""
  }

];

// ======================================================
// ACTION GUIDANCE
// ======================================================

const actionGuidance = [];


// ------------------------------------------------------
// AIR
// ------------------------------------------------------

if (
  airRisk.level === "high" ||
  airRisk.level === "very-high"
) {

  actionGuidance.push({
    domain: "Air Risk",
    priority:
      airRisk.level === "very-high"
        ? "Critical"
        : "High",

    action:
  "Review mapped air-pollution intensity and APSI susceptibility.",

detail:
  "Prioritize locations where mapped air-pollution conditions and atmospheric susceptibility are elevated."
  });

}


// ------------------------------------------------------
// VEGETATION
// ------------------------------------------------------

if (
  vegetationRisk.level === "high" ||
  vegetationRisk.level === "very-high"
) {

  actionGuidance.push({
    domain: "Vegetation Risk",
    priority:
      vegetationRisk.level === "very-high"
        ? "Critical"
        : "High",

    action:
      "Inspect vegetation stress and vegetation-loss zones.",

    detail:
      "Compare NDVI condition with long-term vegetation-loss or gain patterns."
  });

}


// ------------------------------------------------------
// SOIL / LAND
// ------------------------------------------------------

if (
  soilRisk.level === "high" ||
  soilRisk.level === "very-high"
) {

  actionGuidance.push({
    domain: "Soil / Land Risk",
    priority:
      soilRisk.level === "very-high"
        ? "Critical"
        : "High",

    action:
      "Review exposed soil and erosion-prone areas.",

    detail:
      "Check Bare Soil Index and Soil Erosion conditions around disturbed land."
  });

}


// ------------------------------------------------------
// WATER
// ------------------------------------------------------

if (
  waterRisk.level === "high" ||
  waterRisk.level === "very-high"
) {

  actionGuidance.push({
    domain: "Water Sensitivity",
    priority:
      waterRisk.level === "very-high"
        ? "Critical"
        : "High",

    action:
      "Review drainage-adjacent disturbance and runoff pathways.",

    detail:
      "Focus on areas with high drainage density and short distance to drainage features."
  });

}


// ------------------------------------------------------
// MINING
// ------------------------------------------------------

if (
  miningRisk.level === "high" ||
  miningRisk.level === "very-high"
) {

  actionGuidance.push({
    domain: "Mining Pressure",
    priority:
      miningRisk.level === "very-high"
        ? "Critical"
        : "High",

    action:
      "Prioritize this location for closer environmental monitoring.",

    detail:
      Number.isFinite(mineDistance)
        ? `Nearest mining area is approximately ${mineDistance.toFixed(2)} km away.`
        : "Mining proximity requires further review."
  });

}


// ------------------------------------------------------
// NO HIGH-RISK DOMAIN
// ------------------------------------------------------

if (outsideStudyArea) {

  actionGuidance.push({
    domain: "General",
    priority: "No data",

    action:
      "Select a location inside the study area.",

    detail:
      "No mapped GIS data is available at this point, so no risk is calculated."
  });

} else if (actionGuidance.length === 0) {

  actionGuidance.push({
    domain: "General",
    priority: "Routine",

    action:
      "Continue routine environmental monitoring.",

    detail:
      "No domain currently reaches the High or Very High decision-support threshold."
  });

}

// ======================================================
// KEY RISK DRIVERS
// ======================================================

const riskDriverCandidates = [


  {
    label: "Air Pollution",
    score: airPollutionRisk,
    value:
      airPollution.class_name || "Unavailable"
  },

  {
    label: "APSI",
    score: apsiRisk,
    value:
      apsi.class_name || "Unavailable"
  },

  {
    label: "Vegetation Condition",
    score: ndviRisk,
    value:
      ndvi.class_name || "Unavailable"
  },

  {
    label: "Vegetation Change",
    score: vegetationLossRisk,
    value:
      vegetationLoss.class_name || "Unavailable"
  },

  {
    label: "Bare Soil",
    score: bsiRisk,
    value:
      bsi.class_name || "Unavailable"
  },

  {
    label: "Soil Erosion",
    score: soilErosionRisk,
    value:
      soilErosion.class_name || "Unavailable"
  },

  {
    label: "Drainage Density",
    score: drainageDensityRisk,
    value:
      drainageDensity.class_name || "Unavailable"
  },

  {
    label: "Drainage Proximity",
    score: drainageProximityRisk,
    value:
      Number.isFinite(drainageDistance)
        ? `${drainageDistance.toFixed(2)} km`
        : "Unavailable"
  },

  {
    label: "Mining Proximity",
    score: miningRiskScore,
    value:
      Number.isFinite(mineDistance)
        ? `${mineDistance.toFixed(2)} km`
        : "Unavailable"
  }

];


const keyRiskDrivers =
  riskDriverCandidates
    .filter(
      (item) =>
        Number.isFinite(item.score)
    )
    .sort(
      (a, b) =>
        b.score - a.score
    )
    .slice(0, 3)
    .map(
      (item, index) => ({
        ...item,

        rank:
          index + 1,

        risk:
          riskLevelFromScore(
            item.score
          )
      })
    );

  return {

  score,
  status,
  level,
  indicators,
  reasons,

  gisIndicators,

  gisYear:
    spatialSample?.year ?? null,

  domainRisks,

  overallRisk: {
    label:
      outsideStudyArea
        ? NO_MAPPED_DATA_LABEL
        : overallRisk.label,

    level:
      overallRisk.level,

    score:
      overallRiskScore,

    percent:
      overallRiskPercent
  },

  actionGuidance,

  keyRiskDrivers,

  assessmentCoverage: {

    availableDomains:
      availableDomainCount,

    totalDomains:
      totalDomainCount,

    percent:
      dataCoveragePercent,

    confidence:
      assessmentConfidence

  }

};



}

function App() {
  // ======================================================
  // CORE VIEW STATE
  // ======================================================

  const [mode, setMode] = useState("2d");
  const [year, setYear] = useState(2025);

  // ======================================================
  // SCENARIO / WHAT-IF
  // ======================================================

  const [scenarioMode, setScenarioMode] = useState(false);

  const [scenarioValues, setScenarioValues] = useState({
    air: 0,
    vegetation: 0,
    soil: 0,
    water: 0,
    mining: 0
  });

  const [scenarioPreset, setScenarioPreset] = useState(null);

  // ======================================================
  // CHANGE HOTSPOT ANALYSIS
  // ======================================================

  const [hotspotMode, setHotspotMode] = useState(false);
  const [hotspotMetric, setHotspotMetric] = useState("ndvi");
  const [hotspotBaselineYear] = useState(2000);
  const [hotspotDisplayFilter, setHotspotDisplayFilter] =
    useState("all");

  const [hotspotChangeData, setHotspotChangeData] =
    useState(null);
  const [hotspotChangeLoading, setHotspotChangeLoading] =
    useState(false);
  const [hotspotChangeError, setHotspotChangeError] =
    useState("");

  const [hotspotGridData, setHotspotGridData] =
    useState(null);
  const [hotspotGridLoading, setHotspotGridLoading] =
    useState(false);
  const [hotspotGridError, setHotspotGridError] =
    useState("");

  const [hotspotRasterData, setHotspotRasterData] =
    useState(null);
  const [hotspotRasterLoading, setHotspotRasterLoading] =
    useState(false);
  const [hotspotRasterError, setHotspotRasterError] =
    useState("");

  // ======================================================
  // DATA PROVENANCE
  // ======================================================

  const [showProvenance, setShowProvenance] =
    useState(false);

  // Last alignment answer: { url, data } or { url, error: true }
  const [alignmentCheck, setAlignmentCheck] =
    useState(null);

  // ======================================================
  // WATCHLIST / INSPECTION MANAGEMENT
  // ======================================================

  const [watchlistItems, setWatchlistItems] =
  useState(() => {

    try {

      const saved =
        localStorage.getItem(
          "minetwin-watchlist"
        );

      return saved
        ? JSON.parse(saved)
        : [];

    } catch (error) {

      console.error(
        "Unable to load saved watchlist:",
        error
      );

      return [];

    }

  });
  const [watchlistOpen, setWatchlistOpen] =
    useState(false);

  useEffect(() => {

  try {

    localStorage.setItem(
      "minetwin-watchlist",
      JSON.stringify(watchlistItems)
    );

  } catch (error) {

    console.error(
      "Unable to save watchlist:",
      error
    );

  }

}, [watchlistItems]);

  const [baseMapType, setBaseMapType] =
  useState("satellite");

  // ======================================================
  // LEGENDS / FEATURE INSPECTOR / SEARCH
  // ======================================================

  const [lulcLegend, setLulcLegend] = useState([]);
  const [ndviLegend, setNdviLegend] = useState([]);
  const [selectedFeature, setSelectedFeature] =
    useState(null);
    const [
  leaseAssessmentTarget,
  setLeaseAssessmentTarget
] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [selectedSearchResult, setSelectedSearchResult] =
    useState(null);

  // ======================================================
  // LIVE ENVIRONMENT / SPATIAL CONTEXT
  // ======================================================

  const [environmentData, setEnvironmentData] =
    useState(null);
  const [environmentLastUpdated, setEnvironmentLastUpdated] =
    useState(null);
  const [environmentLoading, setEnvironmentLoading] =
    useState(true);
  const [environmentError, setEnvironmentError] =
    useState("");
  const [environmentPopup, setEnvironmentPopup] =
    useState(null);
  const [environmentPoint, setEnvironmentPoint] =
    useState(DEFAULT_ENV_POINT);
  const [environmentPickMode, setEnvironmentPickMode] =
    useState(false);
  const [environmentContext, setEnvironmentContext] =
    useState(null);
  const [environmentContextLoading, setEnvironmentContextLoading] =
    useState(false);
  const [environmentContextError, setEnvironmentContextError] =
    useState("");

  const [spatialSample, setSpatialSample] =
    useState(null);
  const [spatialSampleLoading, setSpatialSampleLoading] =
    useState(false);
  const [spatialSampleError, setSpatialSampleError] =
    useState("");

  // ======================================================
  // HISTORICAL GIS RISK TREND
  // ======================================================

  const [gisRiskTrend, setGisRiskTrend] = useState([]);
  const [gisRiskTrendLoading, setGisRiskTrendLoading] =
    useState(false);
  const [gisRiskTrendError, setGisRiskTrendError] =
    useState("");
  // A failed trend is retried after the next context refresh
  const gisRiskTrendFailed = useRef(false);
  const [gisRiskTrendRetry, setGisRiskTrendRetry] =
    useState(0);

  const [miningLeaseSummary, setMiningLeaseSummary] =
  useState(null);

const [miningLeaseSummaryLoading, setMiningLeaseSummaryLoading] =
  useState(false);

const [miningLeaseSummaryError, setMiningLeaseSummaryError] =
  useState("");

  // ======================================================
  // MAP LAYER VISIBILITY
  // ======================================================

  const [layers, setLayers] = useState({
  baseMap: true,
  mining: false,
  vegetationLoss: false,
  districtBoundary: true,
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
  airPollution: false,
  apsi: false,
  elevation: false,
  geology: false,
  geomorphology: false,
  lineament: false,
  drainage: false,
  expiredMiningLease: false,
  presentMiningLease: true,
  watershed: false,
  roadNetwork: false,
  railwayNetwork: false
});

// ======================================================
// LATEST REQUEST GUARD
// Starting a request aborts the previous one of the same
// kind, so a slow old answer can never replace a newer one.
// ======================================================

const requestControllers = useRef({});

const cancelRequest = (name) => {
  requestControllers.current[name]?.abort();
};

const startRequest = (name) => {

  cancelRequest(name);

  const controller =
    new AbortController();

  requestControllers.current[name] =
    controller;

  return controller.signal;

};

const loadSpatialSample = async (
  point = environmentPoint,
  selectedYear = year
) => {

  const signal =
    startRequest("spatialSample");

  try {

    setSpatialSampleLoading(true);
    setSpatialSampleError("");
    setSpatialSample(null);


    const latitude =
      Number(point?.latitude);

    const longitude =
      Number(point?.longitude);

    const sampleYear =
      Number(selectedYear);


    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {

      throw new Error(
        "Invalid raster sampling coordinates"
      );

    }


    const url =
      `${API_BASE_URL}/api/environment/spatial-sample` +
      `?latitude=${encodeURIComponent(latitude)}` +
      `&longitude=${encodeURIComponent(longitude)}` +
      `&year=${encodeURIComponent(sampleYear)}`;



    const response =
      await fetch(url, { signal });


    if (!response.ok) {

      const body =
        await response.text();

      console.error(
        "Spatial sample API response:",
        response.status,
        body
      );

      throw new Error(
        `Spatial sample request failed (${response.status})`
      );

    }


    const data =
  await response.json();

    if (signal.aborted) {
      return;
    }

setSpatialSample(data);

  } catch (error) {

    // Replaced by a newer request: not an error
    if (signal.aborted) {
      return;
    }

  console.error(
    "Spatial sample error:",
    error
  );

  setSpatialSample(null);

  setSpatialSampleError(
    "GIS raster values unavailable"
  );

} finally {

    if (!signal.aborted) {
      setSpatialSampleLoading(false);
    }

  }

};

// ======================================================
// CHANGE HOTSPOT POINT SAMPLE
// ======================================================

const loadHotspotChangeSample = async (
  point = environmentPoint,
  selectedYear = year,
  metric = hotspotMetric
) => {

  const signal =
    startRequest("hotspotChange");

  try {

    setHotspotChangeLoading(true);
    setHotspotChangeError("");
    setHotspotChangeData(null);


    const latitude =
      Number(point?.latitude);

    const longitude =
      Number(point?.longitude);


    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {

      throw new Error(
        "Invalid hotspot coordinates"
      );

    }


    const url =
      `${API_BASE_URL}/api/environment/change-sample` +
      `?latitude=${encodeURIComponent(latitude)}` +
      `&longitude=${encodeURIComponent(longitude)}` +
      `&year=${encodeURIComponent(selectedYear)}` +
      `&baseline_year=${encodeURIComponent(hotspotBaselineYear)}` +
      `&metric=${encodeURIComponent(metric)}`;


    const response =
      await fetch(url, { signal });


    if (!response.ok) {

      throw new Error(
        "Hotspot change request failed"
      );

    }


    const data =
      await response.json();

    if (signal.aborted) {
      return;
    }


    setHotspotChangeData(
      data
    );

  } catch (error) {

    // Replaced by a newer request: not an error
    if (signal.aborted) {
      return;
    }

    console.error(
      "Hotspot change error:",
      error
    );

    setHotspotChangeData(null);

    setHotspotChangeError(
      "Change analysis unavailable"
    );

  } finally {

    if (!signal.aborted) {
      setHotspotChangeLoading(false);
    }

  }

};

const loadHotspotGrid = async (
  selectedYear = year,
  metric = hotspotMetric
) => {

  const signal =
    startRequest("hotspotGrid");

  try {

    setHotspotGridLoading(true);
    setHotspotGridError("");
    setHotspotGridData(null);


    const url =
      `${API_BASE_URL}/api/environment/change-grid` +
      `?year=${encodeURIComponent(selectedYear)}` +
      `&baseline_year=${encodeURIComponent(hotspotBaselineYear)}` +
      `&metric=${encodeURIComponent(metric)}` +
      `&grid_size=35`;


    const response =
      await fetch(url, { signal });


    if (!response.ok) {

      throw new Error(
        "Hotspot grid request failed"
      );

    }


    const data =
      await response.json();

    if (signal.aborted) {
      return;
    }


    setHotspotGridData(
      data
    );

  } catch (error) {

    // Replaced by a newer request: not an error
    if (signal.aborted) {
      return;
    }

    console.error(
      "Hotspot grid error:",
      error
    );

    setHotspotGridData(null);

    setHotspotGridError(
      "Whole-area hotspot analysis unavailable"
    );

  } finally {

    if (!signal.aborted) {
      setHotspotGridLoading(false);
    }

  }

};

// ======================================================
// LOAD TRUE PIXEL-LEVEL CHANGE RASTER
// ======================================================

const loadHotspotRaster = async (
  selectedYear = year,
  metric = hotspotMetric
) => {

  const signal =
    startRequest("hotspotRaster");

  try {

    setHotspotRasterLoading(true);
    setHotspotRasterError("");
    setHotspotRasterData(null);


    const url =
      `${API_BASE_URL}/api/environment/change-raster` +
      `?year=${encodeURIComponent(selectedYear)}` +
      `&baseline_year=${encodeURIComponent(hotspotBaselineYear)}` +
      `&metric=${encodeURIComponent(metric)}`;


    const response =
      await fetch(url, { signal });


    if (!response.ok) {

      throw new Error(
        "Pixel-level hotspot raster request failed"
      );

    }


    const data =
      await response.json();

    if (signal.aborted) {
      return;
    }


    setHotspotRasterData(
      data
    );


  } catch (error) {

    // Replaced by a newer request: not an error
    if (signal.aborted) {
      return;
    }

    console.error(
      "Hotspot raster error:",
      error
    );


    setHotspotRasterData(
      null
    );


    setHotspotRasterError(
      "Pixel-level hotspot surface unavailable"
    );


  } finally {

    if (!signal.aborted) {
      setHotspotRasterLoading(
        false
      );
    }

  }

};

  const loadEnvironmentContext = async (
  point = environmentPoint
) => {

  const signal =
    startRequest("environmentContext");

  try {

    setEnvironmentContextLoading(true);
    setEnvironmentContextError("");

    const latitude =
      Number(point?.latitude);

    const longitude =
      Number(point?.longitude);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      throw new Error(
        "Invalid environment context coordinates"
      );
    }

    const url =
      `${API_BASE_URL}/api/environment/context` +
      `?latitude=${latitude}` +
      `&longitude=${longitude}`;


    const response =
      await fetch(url, { signal });

    if (!response.ok) {

      const body =
        await response.text();

      console.error(
        "Environment context API response:",
        response.status,
        body
      );

      throw new Error(
        `Context request failed (${response.status})`
      );
    }

    const data =
      await response.json();

    if (signal.aborted) {
      return;
    }

    setEnvironmentContext(data);

    if (gisRiskTrendFailed.current) {
      gisRiskTrendFailed.current = false;
      setGisRiskTrendRetry((count) => count + 1);
    }

  } catch (error) {

    // Replaced by a newer request: not an error
    if (signal.aborted) {
      return;
    }

  console.error(
    "Environment context error:",
    error
  );

  setEnvironmentContext(null);

  setEnvironmentContextError(
    "Location context unavailable"
  );

} finally {

    if (!signal.aborted) {
      setEnvironmentContextLoading(false);
    }
  }
};

  const loadEnvironmentData = async (
  point = environmentPoint
) => {

  const signal =
    startRequest("environmentData");

  try {

    setEnvironmentLoading(true);
    setEnvironmentError("");


    const latitude =
      Number(point?.latitude);

    const longitude =
      Number(point?.longitude);


    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {

      throw new Error(
        "Invalid environmental coordinates"
      );

    }


    const url =
      `${API_BASE_URL}/api/environment/current` +
      `?latitude=${latitude}` +
      `&longitude=${longitude}`;


    const response =
      await fetch(url, { signal });


    if (!response.ok) {

      const errorBody =
        await response.text();

      console.error(
        "Environment API response:",
        response.status,
        errorBody
      );

      throw new Error(
        `Environmental API request failed (${response.status})`
      );

    }


    const data =
  await response.json();

    if (signal.aborted) {
      return;
    }

setEnvironmentData(data);

setEnvironmentLastUpdated(
  new Date()
);

  } catch (error) {

    // Replaced by a newer request: not an error
    if (signal.aborted) {
      return;
    }

  console.error(
    "Environment API error:",
    error
  );

  setEnvironmentData(null);

  setEnvironmentLastUpdated(null);

  setEnvironmentError(
    "Environmental data unavailable"
  );

} finally {

    if (!signal.aborted) {
      setEnvironmentLoading(false);
    }

  }

};

  const handleSearchResultClick = (result) => {

  // ---------------------------------------------
  // Turn on the corresponding layer
  // ---------------------------------------------

  const layerMapping = {
    roadNetwork:
      "roadNetwork",

    railwayNetwork:
      "railwayNetwork",

    expiredMiningLease:
      "expiredMiningLease",

    presentMiningLease:
      "presentMiningLease",

    talukBoundary:
      "talukBoundary",

    watershed:
      "watershed"
  };

  const layerKey =
    layerMapping[result.layer_key];

  if (layerKey) {

    setLayers((previous) => ({
      ...previous,
      [layerKey]: true
    }));

  }

  // Clear any previous manually clicked feature
setSelectedFeature(null);

  // Send result to MapView
  setSelectedSearchResult(result);

  // Close result dropdown
  setSearchResults([]);
};

  // =============================================
  // SEARCH
  // =============================================

  const handleSearch = async () => {

    const query =
      searchQuery.trim();

    if (query.length < 2) {
      setSearchResults([]);
      setSearchError(
        "Enter at least 2 characters."
      );
      return;
    }

    try {

      setSearchLoading(true);
      setSearchError("");

      const response =
        await fetch(
          `${API_BASE_URL}/api/search?q=${encodeURIComponent(query)}&limit=20`
        );

      if (!response.ok) {
        throw new Error(
          "Search request failed"
        );
      }

      const data =
        await response.json();

      setSearchResults(
        data.results || []
      );

      if (
        !data.results ||
        data.results.length === 0
      ) {
        setSearchError(
          "No matching features found."
        );
      }

    } catch (error) {

      console.error(
        "Search error:",
        error
      );

      setSearchResults([]);

      setSearchError(
        "Unable to search the database."
      );

    } finally {

      setSearchLoading(false);

    }
  };

useEffect(() => {

  const refreshEnvironment = () => {

    loadEnvironmentData(
      environmentPoint
    );

    loadEnvironmentContext(
      environmentPoint
    );
  };

  refreshEnvironment();

  const interval =
    setInterval(
      refreshEnvironment,
      10 * 60 * 1000
    );

  return () => {
    clearInterval(interval);
  };

}, [
  environmentPoint.latitude,
  environmentPoint.longitude
]);


useEffect(() => {

  loadSpatialSample(
    environmentPoint,
    year
  );

}, [
  environmentPoint.latitude,
  environmentPoint.longitude,
  year
]);

useEffect(() => {

  let cancelled = false;

  const loadMiningLeaseSummary = async () => {

    try {

      setMiningLeaseSummaryLoading(true);
      setMiningLeaseSummaryError("");

      const response =
        await fetch(
          `${API_BASE_URL}/api/mining/lease-summary`
        );

      if (!response.ok) {
        throw new Error(
          "Mining lease summary request failed"
        );
      }

      const data =
        await response.json();

      if (!cancelled) {
        setMiningLeaseSummary(data);
      }

    } catch (error) {

      console.error(
        "Mining lease summary error:",
        error
      );

      if (!cancelled) {
        setMiningLeaseSummary(null);

        setMiningLeaseSummaryError(
          "Mining lease summary unavailable"
        );
      }

    } finally {

      if (!cancelled) {
        setMiningLeaseSummaryLoading(false);
      }

    }

  };

  loadMiningLeaseSummary();

  return () => {
    cancelled = true;
  };

}, []);

useEffect(() => {

  if (!hotspotMode) {

    cancelRequest("hotspotChange");
    setHotspotChangeLoading(false);
    setHotspotChangeData(null);
    setHotspotChangeError("");

    return;

  }


  loadHotspotChangeSample(
    environmentPoint,
    year,
    hotspotMetric
  );

}, [
  hotspotMode,
  hotspotMetric,
  hotspotBaselineYear,
  environmentPoint.latitude,
  environmentPoint.longitude,
  year
]);

useEffect(() => {

  if (!hotspotMode) {

    cancelRequest("hotspotGrid");
    setHotspotGridLoading(false);
    setHotspotGridData(null);
    setHotspotGridError("");

    return;

  }


  loadHotspotGrid(
    year,
    hotspotMetric
  );

}, [
  hotspotMode,
  hotspotMetric,
  hotspotBaselineYear,
  year
]);

// ======================================================
// TRUE PIXEL-LEVEL HOTSPOT RASTER EFFECT
// ======================================================

useEffect(() => {

  if (!hotspotMode) {

    cancelRequest("hotspotRaster");
    setHotspotRasterLoading(false);
    setHotspotRasterData(
      null
    );

    setHotspotRasterError(
      ""
    );

    return;

  }


  loadHotspotRaster(
    year,
    hotspotMetric
  );


}, [
  hotspotMode,
  hotspotMetric,
  hotspotBaselineYear,
  year
]);

const hotspotClassification = (() => {

  if (
    !hotspotChangeData ||
    hotspotChangeData.status !== "ok"
  ) {
    return null;
  }


  const change =
    Number(
      hotspotChangeData.change
    );


  if (!Number.isFinite(change)) {
    return null;
  }


  if (hotspotMetric === "ndvi") {

    if (change < 0) {

      return {
        label:
          "Environmental Hotspot",

        level:
          "hotspot",

        description:
          "Vegetation condition has declined compared with the baseline year."
      };

    }


    if (change > 0) {

      return {
        label:
          "Environmental Improvement",

        level:
          "improvement",

        description:
          "Vegetation condition has improved compared with the baseline year."
      };

    }

  }


  if (hotspotMetric === "bsi") {

    if (change > 0) {

      return {
        label:
          "Environmental Hotspot",

        level:
          "hotspot",

        description:
          "Bare-soil condition has increased compared with the baseline year."
      };

    }


    if (change < 0) {

      return {
        label:
          "Environmental Improvement",

        level:
          "improvement",

        description:
          "Bare-soil condition has reduced compared with the baseline year."
      };

    }

  }


  return {
    label:
      "Stable",

    level:
      "stable",

    description:
      "No significant class change is detected at the selected point."
  };

})();

const hotspotSeverity = (() => {

  if (
    !hotspotChangeData ||
    hotspotChangeData.status !== "ok"
  ) {
    return null;
  }


  const absoluteChange =
    Number(
      hotspotChangeData.absolute_change
    );


  if (!Number.isFinite(absoluteChange)) {
    return null;
  }


  if (absoluteChange === 0) {

    return {
      label: "No Change",
      level: "none"
    };

  }


  if (absoluteChange <= 1) {

    return {
      label: "Low",
      level: "low"
    };

  }


  if (absoluteChange <= 2) {

    return {
      label: "Moderate",
      level: "moderate"
    };

  }


  return {
    label: "High",
    level: "high"
  };

})();

  const addCurrentHotspotToWatchlist = () => {

  if (
    !hotspotChangeData ||
    hotspotChangeData.status !== "ok"
  ) {
    return;
  }


  const latitude =
    Number(
      hotspotChangeData.location?.latitude
    );

  const longitude =
    Number(
      hotspotChangeData.location?.longitude
    );


  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return;
  }


  const id =
    `${hotspotMetric}-${year}-${latitude.toFixed(5)}-${longitude.toFixed(5)}`;


  setWatchlistItems(
    (current) => {

      const alreadyExists =
        current.some(
          (item) =>
            item.id === id
        );


      if (alreadyExists) {
        return current;
      }


      return [
        ...current,
        {

          id,

          metric:
            hotspotMetric.toUpperCase(),

          baselineYear:
            hotspotBaselineYear,

          year,

          latitude,

          longitude,

          change:
            hotspotChangeData.change,

          status:
            hotspotClassification?.label ??
            "Unknown",

          severity:
            hotspotSeverity?.label ??
            "Unknown",

          inspectionStatus: "Open",

note: "",

createdAt:
  new Date().toISOString()

        }
      ];

    }
  );


  setWatchlistOpen(true);

};



// ======================================================
// WATCHLIST ITEM MANAGEMENT
// ======================================================

const updateWatchlistStatus = (
  id,
  inspectionStatus
) => {

  setWatchlistItems(
    (current) =>
      current.map(
        (item) =>
          item.id === id
            ? {
                ...item,
                inspectionStatus
              }
            : item
      )
  );

};


const updateWatchlistNote = (
  id,
  note
) => {

  setWatchlistItems(
    (current) =>
      current.map(
        (item) =>
          item.id === id
            ? {
                ...item,
                note
              }
            : item
      )
  );

};


const removeWatchlistItem = (
  id
) => {

  setWatchlistItems(
    (current) =>
      current.filter(
        (item) =>
          item.id !== id
      )
  );

};

const focusWatchlistItem = (item) => {

  const latitude =
    Number(item.latitude);

  const longitude =
    Number(item.longitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return;
  }

  handleEnvironmentPointSelect({
    latitude,
    longitude
  });

  setSelectedSearchResult({
    category: "watchlist",
    feature_id: item.id,
    title: `${item.metric} Watchlist Location`,
    subtitle: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,

    latitude,
    longitude,

    center: [
      longitude,
      latitude
    ],

    zoom: 13
  });

  setWatchlistOpen(false);

};

const exportWatchlistToCsv = () => {

  if (watchlistItems.length === 0) {
    return;
  }

  const escapeCsv = (value) => {

    const text =
      value == null
        ? ""
        : String(value);

    return `"${text.replaceAll('"', '""')}"`;

  };


  const headers = [
    "Metric",
    "Baseline Year",
    "Selected Year",
    "Latitude",
    "Longitude",
    "Change",
    "Change Status",
    "Severity",
    "Inspection Status",
    "Inspection Note",
    "Saved At"
  ];


  const rows =
    watchlistItems.map(
      (item) => [

        item.metric,
        item.baselineYear,
        item.year,

        Number(item.latitude).toFixed(5),
        Number(item.longitude).toFixed(5),

        item.change,
        item.status,
        item.severity,

        item.inspectionStatus,
        item.note,

        item.createdAt
          ? new Date(
              item.createdAt
            ).toLocaleString("en-IN")
          : ""

      ]
    );


  const csv =
    [
      headers,
      ...rows
    ]
      .map(
        (row) =>
          row.map(
            escapeCsv
          ).join(",")
      )
      .join("\n");


  const blob =
    new Blob(
      [csv],
      {
        type:
          "text/csv;charset=utf-8;"
      }
    );


  const url =
    URL.createObjectURL(blob);


  const link =
    document.createElement("a");

  link.href = url;

  link.download =
    `minetwin_watchlist_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

  document.body.appendChild(link);

  link.click();

  document.body.removeChild(link);

  URL.revokeObjectURL(url);

};


// ======================================================
// PIXEL-LEVEL HOTSPOT RASTER SUMMARY
// ======================================================

const hotspotRasterSummary = (() => {

  if (
    !hotspotRasterData ||
    hotspotRasterData.status !== "ok"
  ) {
    return null;
  }


  const summary =
    hotspotRasterData.summary;


  const classes =
    hotspotRasterData.classes;


  if (
    !summary ||
    !classes
  ) {
    return null;
  }


  const area = (
    classId
  ) => {

    return Number(
      classes?.[classId]?.area_ha ?? 0
    );

  };


  return {

    hotspotArea:
      Number(
        summary.hotspot_area_ha ?? 0
      ),

    stableArea:
      Number(
        summary.stable_area_ha ?? 0
      ),

    improvementArea:
      Number(
        summary.improvement_area_ha ?? 0
      ),


    highHotspot:
      area("1"),

    moderateHotspot:
      area("2"),

    lowHotspot:
      area("3"),


    stable:
      area("4"),


    lowImprovement:
      area("5"),

    moderateImprovement:
      area("6"),

    highImprovement:
      area("7")

  };

})();

// ======================================================
// SOURCE RASTER ALIGNMENT CHECK
// Compares the grids of the two source rasters on the server
// ======================================================

const alignmentUrl =
  `${API_BASE_URL}/api/environment/change-alignment` +
  `?year=${encodeURIComponent(year)}` +
  `&baseline_year=${encodeURIComponent(hotspotBaselineYear)}` +
  `&metric=${encodeURIComponent(hotspotMetric)}`;

useEffect(() => {

  if (!showProvenance) {
    return;
  }

  const controller =
    new AbortController();

  const loadAlignmentCheck = async () => {

    try {

      const response =
        await fetch(alignmentUrl, {
          signal: controller.signal
        });

      if (!response.ok) {
        throw new Error(
          `Alignment check failed (${response.status})`
        );
      }

      const data =
        await response.json();

      if (!controller.signal.aborted) {
        setAlignmentCheck({
          url: alignmentUrl,
          data
        });
      }

    } catch (error) {

      if (controller.signal.aborted) {
        return;
      }

      console.error(
        "Alignment check error:",
        error
      );

      setAlignmentCheck({
        url: alignmentUrl,
        error: true
      });

    }

  };

  loadAlignmentCheck();

  return () => {
    controller.abort();
  };

}, [
  showProvenance,
  alignmentUrl
]);

// An answer for another metric or year counts as still loading
const alignmentInfo =
  describeAlignment(
    alignmentCheck?.url === alignmentUrl
      ? alignmentCheck
      : null
  );

// ======================================================
// DATA PROVENANCE INFORMATION
// ======================================================

const provenanceInfo = {

  dataset:
    hotspotMetric === "ndvi"
      ? "NDVI Environmental Change"
      : "Bare Soil Index Environmental Change",

  metric:
    hotspotMetric.toUpperCase(),

  baselineYear:
    hotspotBaselineYear,

  selectedYear:
    year,

  source:
    "Project COG raster dataset",

  derivedProduct:
    "Pixel-level environmental change raster",

  processing:
    "Baseline and selected-year raster differencing",

  classification:
    "7-class environmental change classification",

  crs:
    alignmentInfo.crs,

  resolution:
    alignmentInfo.resolution,

  dataType:
    "UInt8 categorical raster",

  delivery:
    "COG / TiTiler / MapLibre",

  alignment:
    alignmentInfo.alignment,

  status:
    alignmentInfo.status

};

// ======================================================
// HISTORICAL GIS RISK TREND EFFECT
// The key holds only the context values the trend uses, so the
// 10-minute environment refresh does not reload the trend.
// ======================================================

const trendContextKey =
  environmentContext
    ? JSON.stringify([
        environmentContext.location?.latitude ?? null,
        environmentContext.location?.longitude ?? null,
        environmentContext.nearest_mine?.distance_km ?? null,
        environmentContext.nearest_drainage?.distance_km ?? null
      ])
    : null;

useEffect(() => {

  if (!trendContextKey) {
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


  const [
    contextLatitude,
    contextLongitude,
    mineDistance,
    drainageDistance
  ] = JSON.parse(trendContextKey);

  const trendContext = {
    nearest_mine: {
      distance_km: mineDistance
    },
    nearest_drainage: {
      distance_km: drainageDistance
    }
  };


  // Avoid using context belonging
  // to the previously selected point.

  if (
    Number.isFinite(contextLatitude) &&
    Number.isFinite(contextLongitude) &&
    (
      Math.abs(
        contextLatitude - latitude
      ) > 0.00001 ||
      Math.abs(
        contextLongitude - longitude
      ) > 0.00001
    )
  ) {

    return;

  }


  let cancelled = false;


  const loadHistoricalRiskTrend =
    async () => {

      try {

        setGisRiskTrendLoading(true);
        setGisRiskTrendError("");
        setGisRiskTrend([]);


        const requests =
          years.map(
            async (trendYear) => {

              const url =
                `${API_BASE_URL}/api/environment/spatial-sample` +
                `?latitude=${encodeURIComponent(latitude)}` +
                `&longitude=${encodeURIComponent(longitude)}` +
                `&year=${encodeURIComponent(trendYear)}`;


              const response =
                await fetch(url);


              if (!response.ok) {

                throw new Error(
                  `Risk trend request failed for ${trendYear}`
                );

              }


              const data =
                await response.json();


              return (
                calculateHistoricalGisRisk(
                  data,
                  trendContext
                )
              );

            }
          );


        const results =
          await Promise.all(
            requests
          );


        if (!cancelled) {

          setGisRiskTrend(
            results
          );

        }

      } catch (error) {

        console.error(
          "Historical GIS risk trend error:",
          error
        );


        if (!cancelled) {

          gisRiskTrendFailed.current = true;

          setGisRiskTrend([]);

          setGisRiskTrendError(
            "Historical GIS risk trend unavailable"
          );

        }

      } finally {

        if (!cancelled) {
          setGisRiskTrendLoading(false);
        }

      }

    };


  loadHistoricalRiskTrend();


  return () => {
    cancelled = true;
  };


}, [
  environmentPoint.latitude,
  environmentPoint.longitude,
  trendContextKey,
  gisRiskTrendRetry
]);


const handleEnvironmentPointSelect = (
  point,
  options = {}
) => {

  const nextPoint = {

    latitude:
      Number(
        point.latitude.toFixed(6)
      ),

    longitude:
      Number(
        point.longitude.toFixed(6)
      )

  };

  if (
  !options.preserveLeaseAssessment
) {
  setLeaseAssessmentTarget(null);
}


  // Clear data belonging to the previous point
  setEnvironmentData(null);
  setEnvironmentContext(null);
  setSpatialSample(null);
  setGisRiskTrend([]);

  // Clear previous refresh timestamp
  setEnvironmentLastUpdated(null);

  // Clear previous errors
  setEnvironmentError("");
  setEnvironmentContextError("");
  setSpatialSampleError("");
  setGisRiskTrendError("");


  setEnvironmentPoint(
    nextPoint
  );


  setEnvironmentPickMode(
    false
  );

};

// ======================================================
// PRESENT MINING LEASE ASSESSMENT
// Uses lease centroid as assessment location
// ======================================================

const handleAssessSelectedLease = () => {

  if (
    !selectedFeature ||
    selectedFeature.layerId !==
      "present-mining-lease-fill"
  ) {
    return;
  }

  const properties =
    selectedFeature.properties || {};

  const latitude =
    Number(
      properties.centrd_lat
    );

  const longitude =
    Number(
      properties.cenrd_long
    );

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {

    console.warn(
      "Selected lease does not have valid centroid coordinates."
    );

    return;
  }

  setLeaseAssessmentTarget({
    mineName:
      properties.mine_name ||
      "Present Mining Lease",

    mineCode:
      properties.mine_code ||
      null,

    mineral:
      properties.mineral_na ||
      null,

    leaseHolder:
      properties.name_of_le ||
      null,

    leaseArea:
      properties.lease_area ??
      null,

    latitude,
    longitude
  });

  handleEnvironmentPointSelect(
  {
    latitude,
    longitude
  },
  {
    preserveLeaseAssessment: true
  }
);

  setEnvironmentPopup(
    "assessment"
  );

};


  // =============================================
  // SEARCH - ENTER KEY
  // =============================================

  const handleSearchKeyDown = (event) => {

    if (event.key === "Enter") {
      handleSearch();
    }

  };

  const selectedFeatureMeta =
  selectedFeature
    ? getFeatureMeta(selectedFeature)
    : null;

  const situationAssessment =
  buildSituationAssessment(
    environmentData,
    environmentContext,
    spatialSample
  );

  const isSelectedLeaseAssessed =
  selectedFeature?.layerId ===
    "present-mining-lease-fill" &&
  leaseAssessmentTarget &&
  (
    (
      leaseAssessmentTarget.mineCode &&
      selectedFeature.properties?.mine_code &&
      String(leaseAssessmentTarget.mineCode) ===
        String(selectedFeature.properties.mine_code)
    ) ||
    (
      leaseAssessmentTarget.mineName &&
      selectedFeature.properties?.mine_name &&
      leaseAssessmentTarget.mineName ===
        selectedFeature.properties.mine_name
    )
  );

  // ======================================================
// SCENARIO / WHAT-IF ASSESSMENT
// ======================================================

const scenarioAssessment = (() => {

  if (
    !situationAssessment?.domainRisks
  ) {
    return null;
  }


  const domainKeyMap = {

    "Air Risk":
      "air",

    "Vegetation Risk":
      "vegetation",

    "Soil / Land Risk":
      "soil",

    "Water Sensitivity":
      "water",

    "Mining Pressure":
      "mining"

  };


  const domains =
    situationAssessment.domainRisks.map(
      (domain) => {

        const key =
          domainKeyMap[
            domain.label
          ];


        const adjustment =
          key
            ? Number(
                scenarioValues[key] ?? 0
              )
            : 0;


        if (
          !Number.isFinite(
            domain.score
          )
        ) {

          return {
            ...domain,

            scenarioKey:
              key,

            adjustment,

            scenarioScore:
              null,

            scenarioRisk:
              riskLevelFromScore(
                null
              )
          };

        }


        const scenarioScore =
          Math.min(
            4,
            Math.max(
              0,

              domain.score +
              adjustment
            )
          );


        return {
          ...domain,

          scenarioKey:
            key,

          adjustment,

          scenarioScore,

          scenarioRisk:
            riskLevelFromScore(
              scenarioScore
            )
        };

      }
    );


  const validDomains =
    domains.filter(
      (domain) =>
        Number.isFinite(
          domain.scenarioScore
        )
    );


  const totalWeight =
    validDomains.reduce(
      (total, domain) =>
        total +
        domain.weight,
      0
    );


  const score =
    totalWeight > 0
      ? (
          validDomains.reduce(
            (total, domain) =>
              total +
              (
                domain.scenarioScore *
                domain.weight
              ),
            0
          ) /
          totalWeight
        )
      : null;


  const risk =
    riskLevelFromScore(
      score
    );


  const percent =
    Number.isFinite(score)
      ? Math.round(
          (
            score /
            4
          ) *
          100
        )
      : null;


  const baselineScore =
    situationAssessment
      ?.overallRisk
      ?.score;


  const baselinePercent =
    situationAssessment
      ?.overallRisk
      ?.percent;


  const difference =
    Number.isFinite(score) &&
    Number.isFinite(
      baselineScore
    )
      ? score -
        baselineScore
      : null;


  const differencePercent =
    Number.isFinite(percent) &&
    Number.isFinite(
      baselinePercent
    )
      ? percent -
        baselinePercent
      : null;


  return {

    domains,

    score,

    percent,

    label:
      risk.label,

    level:
      risk.level,

    baselineScore,

    baselinePercent,

    difference,

    differencePercent

  };

})();

// ======================================================
// SCENARIO DOMAIN IMPACT SUMMARY
// ======================================================

const scenarioDomainImpact = (() => {

  if (
    !scenarioAssessment?.domains?.length
  ) {
    return null;
  }


  const changedDomains =
    scenarioAssessment.domains
      .filter(
        (domain) =>
          Number.isFinite(domain.score) &&
          Number.isFinite(domain.scenarioScore)
      )
      .map(
        (domain) => ({
          ...domain,

          change:
            domain.scenarioScore -
            domain.score
        })
      );


  if (!changedDomains.length) {
    return null;
  }


  const biggestWorsening =
    [...changedDomains]
      .sort(
        (a, b) =>
          b.change -
          a.change
      )[0];


  const biggestImprovement =
    [...changedDomains]
      .sort(
        (a, b) =>
          a.change -
          b.change
      )[0];


  return {

    biggestWorsening:
      biggestWorsening.change > 0
        ? biggestWorsening
        : null,

    biggestImprovement:
      biggestImprovement.change < 0
        ? biggestImprovement
        : null

  };

})();

const gisTrendSummary = (() => {

  if (
    !gisRiskTrend ||
    gisRiskTrend.length < 2
  ) {
    return null;
  }


  const valid =
    gisRiskTrend.filter(
      (item) =>
        Number.isFinite(item.score)
    );


  if (valid.length < 2) {
    return null;
  }


  const first =
    valid[0];

  const latest =
    valid[valid.length - 1];


  const change =
    latest.score -
    first.score;


  const changePercent =
    Math.round(
      (
        change /
        4
      ) * 100
    );


  const peak =
    valid.reduce(
      (highest, item) =>
        item.score >
        highest.score
          ? item
          : highest,
      valid[0]
    );


  let direction =
    "Stable";


  if (change >= 0.5) {

    direction =
      "Increasing";

  } else if (
    change <= -0.5
  ) {

    direction =
      "Decreasing";

  }


  return {

    startYear:
      first.year,

    endYear:
      latest.year,

    startPercent:
      first.percent,

    endPercent:
      latest.percent,

    changePercent,

    direction,

    peakYear:
      peak.year,

    peakPercent:
      peak.percent,

    peakLabel:
      peak.label

  };

})();

// ======================================================
// SELECTED YEAR VS BASELINE
// ======================================================

const selectedYearComparison = (() => {

  if (
    !gisRiskTrend ||
    gisRiskTrend.length === 0
  ) {
    return null;
  }


  const baseline =
    gisRiskTrend.find(
      (item) =>
        Number(item.year) === 2000
    );


  const selected =
    gisRiskTrend.find(
      (item) =>
        Number(item.year) === Number(year)
    );


  if (
    !baseline ||
    !selected ||
    !Number.isFinite(baseline.score) ||
    !Number.isFinite(selected.score)
  ) {
    return null;
  }


  const difference =
    selected.score -
    baseline.score;


  const differencePercent =
    Math.round(
      (
        difference /
        4
      ) * 100
    );


  let status =
    "No significant change";


  if (difference >= 0.5) {

    status =
      "Risk increased";

  } else if (
    difference <= -0.5
  ) {

    status =
      "Risk decreased";

  }


  return {

    baselineYear:
      baseline.year,

    baselinePercent:
      baseline.percent,

    selectedYear:
      selected.year,

    selectedPercent:
      selected.percent,

    differencePercent,

    status

  };

})();

const managementInterpretation = (() => {

  if (!situationAssessment) {
    return null;
  }

  const riskLabel =
    situationAssessment.overallRisk?.label ||
    "Unavailable";

  const riskPercent =
    situationAssessment.overallRisk?.percent;

  const drivers =
    situationAssessment.keyRiskDrivers
      ?.slice(0, 3)
      .map((driver) => driver.label)
      .filter(Boolean) || [];

  const driverText =
    drivers.length > 0
      ? drivers.join(", ")
      : "available environmental indicators";

  const trendText =
    gisTrendSummary?.direction
      ? gisTrendSummary.direction.toLowerCase()
      : "currently unavailable";

  let priority = "Routine";

  const riskLevel =
    situationAssessment.overallRisk?.level;

  if (riskLevel === "very-high") {
    priority = "Critical";
  } else if (riskLevel === "high") {
    priority = "High";
  } else if (riskLevel === "moderate") {
    priority = "Moderate";
  } else if (riskLevel === "low") {
    priority = "Low";
  }

  if (
    situationAssessment.overallRisk &&
    !Number.isFinite(riskPercent)
  ) {
    return {
      priority: "Routine",

      text:
        "GIS environmental risk is not calculated because no mapped GIS data is available for this location.",

      recommendation:
        "Check that the location is inside the study area, then refresh."
    };
  }


  return {
    priority,

    text:
      `The lease currently has ${riskLabel.toLowerCase()} GIS environmental risk` +
      `${Number.isFinite(riskPercent) ? ` (${riskPercent}%)` : ""}. ` +
      `The main mapped risk drivers are ${driverText}. ` +
      `Historical GIS risk is ${trendText}.`,

    recommendation:
      priority === "Critical"
        ? "Immediate environmental review and focused monitoring are recommended."
        : priority === "High"
          ? "Priority monitoring should focus on the dominant environmental risk drivers."
          : priority === "Moderate"
            ? "Continue targeted monitoring and review any worsening indicators."
            : "Continue routine environmental monitoring."
  };

})();

// ======================================================
// DOMAIN CHANGE DRIVERS
// ======================================================

const selectedYearDomainChanges = (() => {

  if (
    !Array.isArray(gisRiskTrend) ||
    gisRiskTrend.length === 0
  ) {
    return [];
  }


  const baseline =
    gisRiskTrend.find(
      (item) =>
        Number(item.year) === 2000
    );


  const selected =
    gisRiskTrend.find(
      (item) =>
        Number(item.year) === Number(year)
    );


  if (
    !baseline?.domains ||
    !selected?.domains
  ) {
    return [];
  }


  const domainDefinitions = [
    {
      key: "air",
      label: "Air Risk"
    },
    {
      key: "vegetation",
      label: "Vegetation Risk"
    },
    {
      key: "soil",
      label: "Soil / Land Risk"
    },
    {
      key: "water",
      label: "Water Sensitivity"
    },
    {
      key: "mining",
      label: "Mining Pressure"
    }
  ];


  return domainDefinitions
    .map((domain) => {

      const baselineScore =
        baseline.domains?.[
          domain.key
        ];


      const selectedScore =
        selected.domains?.[
          domain.key
        ];


      if (
        !Number.isFinite(
          baselineScore
        ) ||
        !Number.isFinite(
          selectedScore
        )
      ) {
        return null;
      }


      const difference =
        selectedScore -
        baselineScore;


      const differencePercent =
        Math.round(
          (difference / 4) * 100
        );


      let direction =
        "Stable";


      if (difference > 0.1) {

        direction =
          "Increased";

      } else if (
        difference < -0.1
      ) {

        direction =
          "Decreased";

      }


      return {
        ...domain,
        baselineScore,
        selectedScore,
        difference,
        differencePercent,
        direction
      };

    })
    .filter(Boolean)
    .sort(
      (a, b) =>
        Math.abs(b.difference) -
        Math.abs(a.difference)
    );

})();

// ======================================================
// HISTORICAL CHANGE INSIGHT
// ======================================================

const historicalChangeInsight = (() => {

  if (
    !Array.isArray(
      selectedYearDomainChanges
    ) ||
    selectedYearDomainChanges.length === 0
  ) {
    return null;
  }


  const changedDomains =
    selectedYearDomainChanges.filter(
      (domain) =>
        Math.abs(
          domain.difference
        ) > 0.1
    );


  if (changedDomains.length === 0) {

    return {
      type: "stable",

      title:
        "No major domain change",

      message:
        `GIS risk conditions in ${year} are broadly similar to the 2000 baseline.`
    };

  }


  const dominant =
    changedDomains[0];


  const direction =
    dominant.difference > 0
      ? "increased"
      : "decreased";


  const overallDirection =
    selectedYearComparison
      ?.differencePercent > 0
      ? "higher"
      : selectedYearComparison
          ?.differencePercent < 0
        ? "lower"
        : "similar";


  return {

    type:
      dominant.difference > 0
        ? "increase"
        : "decrease",

    title:
      `${dominant.label} is the main change driver`,

    message:
      `${dominant.label} ${direction} by ` +
      `${Math.abs(
        dominant.differencePercent
      )}% compared with 2000. ` +
      `Overall GIS environmental risk in ${year} is ` +
      `${overallDirection} than the baseline.`

  };

})();

const historicalTrendBasis = {

  dynamic: [
    "NDVI",
    "Bare Soil Index"
  ],

  static: [
    "Vegetation Loss",
    "Soil Erosion",
    "Air Pollution",
    "APSI",
    "Drainage Density",
    "Drainage Proximity",
    "Mining Proximity"
  ]

};

  const formattedEnvironmentUpdate =
  environmentLastUpdated
    ? environmentLastUpdated.toLocaleString(
        "en-IN",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit"
        }
      )
    : "Not refreshed";

const toggleLayer = (key, visible) => {
  setLayers((current) => ({
    ...current,
    [key]: visible
  }));
};

  return (
    <div className="app-shell">

      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"></div>

          <div>
            <h1>Ballari–Vijayanagara</h1>
            <span>Mine–Environment Digital Twin</span>
          </div>
        </div>

        <div className="mode-switch">
          <button
            className={mode === "2d" ? "active" : ""}
            onClick={() => setMode("2d")}
          >
            2D
          </button>

          <button
            className={mode === "3d" ? "active" : ""}
            onClick={() => setMode("3d")}
          >
            Explore 3D
          </button>
        </div>

        <button
  type="button"
  className={
    scenarioMode
      ? "scenario-mode-button active"
      : "scenario-mode-button"
  }
  onClick={() =>
    setScenarioMode(
      (current) => !current
    )
  }
>
  Scenario Mode
  <span>
    {scenarioMode
      ? "ON"
      : "OFF"}
  </span>
</button>

<div className="hotspot-topbar-control">

  <button
    type="button"
    className={
      hotspotMode
        ? "hotspot-mode-button active"
        : "hotspot-mode-button"
    }
    onClick={() =>
      setHotspotMode(
        (current) => !current
      )
    }
  >
    Change Hotspot

    <span>
      {hotspotMode
        ? "ON"
        : "OFF"}
    </span>
  </button>


  {hotspotMode && (

    <div className="hotspot-metric-switch">

      <button
        type="button"
        className={
          hotspotMetric === "ndvi"
            ? "active"
            : ""
        }
        onClick={() =>
          setHotspotMetric("ndvi")
        }
      >
        NDVI
      </button>


      <button
        type="button"
        className={
          hotspotMetric === "bsi"
            ? "active"
            : ""
        }
        onClick={() =>
          setHotspotMetric("bsi")
        }
      >
        BSI
      </button>

    </div>

  )}

  <button
  type="button"
  className={
    showProvenance
      ? "provenance-button active"
      : "provenance-button"
  }
  onClick={() =>
    setShowProvenance(
      (current) => !current
    )
  }
>
  Data Info
</button>

<button
  type="button"
  className={
    watchlistOpen
      ? "watchlist-topbar-button active"
      : "watchlist-topbar-button"
  }
  onClick={() =>
    setWatchlistOpen(
      (current) => !current
    )
  }
>
  Watchlist

  {watchlistItems.length > 0 && (
    <span>
      {watchlistItems.length}
    </span>
  )}

</button>


</div>

        <div className="status">
          Ballari–Vijayanagara
          <br />
          <span>Digital Twin Platform</span>
        </div>
      </header>

      <main className="main-layout">

        <aside className="left-panel">

          <Panel title="Terrain">

  <Layer
    checked={baseMapType === "street"}
    label="Street Map"
    color="#53695b"
    onChange={(visible) =>
      setBaseMapType(
        visible
          ? "street"
          : "none"
      )
    }
  />

  <Layer
    checked={baseMapType === "satellite"}
    label="Satellite"
    color="#708090"
    onChange={(visible) =>
      setBaseMapType(
        visible
          ? "satellite"
          : "none"
      )
    }
  />
            <Layer
  checked={layers.elevation}
  label="Elevation"
  color="#8c9b62"
  onChange={(visible) =>
    toggleLayer("elevation", visible)
  }
/>
          </Panel>

          <Panel title="Administrative">
            <Layer
  checked={layers.districtBoundary}
  label="District Boundary"
  color="#eeeeee"
  onChange={(visible) =>
    toggleLayer("districtBoundary", visible)
  }
/>
            <Layer
  checked={layers.talukBoundary}
  label="Taluk Boundary"
  color="#cccccc"
  onChange={(visible) =>
    toggleLayer("talukBoundary", visible)
  }
/>
          </Panel>


          <Panel title="Transportation">

  <Layer
    checked={layers.roadNetwork}
    label="Road Network"
    color="#f59e0b"
    onChange={(visible) =>
      toggleLayer("roadNetwork", visible)
    }
  />

  <Layer
    checked={layers.railwayNetwork}
    label="Railway Network"
    color="#303030"
    onChange={(visible) =>
      toggleLayer("railwayNetwork", visible)
    }
  />

</Panel>

          <Panel title="Mining">
            <Layer
  checked={layers.mining}
  label="Mining Extent"
  color="#d14b9b"
  onChange={(visible) =>
    toggleLayer("mining", visible)
  }
/>
            <Layer
  checked={layers.expiredMiningLease}
  label="Expired Mining Lease"
  color="#ff8c42"
  onChange={(visible) =>
    toggleLayer("expiredMiningLease", visible)
  }
/>
<Layer
  checked={layers.presentMiningLease}
  label="Present Mining Lease"
  color="#00c853"
  onChange={(visible) =>
    toggleLayer(
      "presentMiningLease",
      visible
    )
  }
/>
          </Panel>

          <Panel title="Geology">

  <Layer
    checked={layers.geology}
    label="Geology"
    color="#c77c48"
    onChange={(visible) =>
      toggleLayer("geology", visible)
    }
  />

  <Layer
    checked={layers.geomorphology}
    label="Geomorphology"
    color="#87b86b"
    onChange={(visible) =>
      toggleLayer("geomorphology", visible)
    }
  />

  <Layer
    checked={layers.lineament}
    label="Lineament"
    color="#ff4d4d"
    onChange={(visible) =>
      toggleLayer("lineament", visible)
    }
  />

</Panel>

          <Panel title="Land & Vegetation">
            <Layer
  checked={layers.lulc}
  label="LULC"
  color="#91a96c"
  onChange={(visible) =>
    toggleLayer("lulc", visible)
  }
/>
            <Layer
  checked={layers.ndvi}
  label="NDVI"
  color="#4CAF50"
  onChange={(visible) =>
    toggleLayer("ndvi", visible)
  }
/>
            <Layer
  checked={layers.vegetationLoss}
  label="Vegetation Loss"
  color="#d75847"
  onChange={(visible) =>
    toggleLayer("vegetationLoss", visible)
  }
/>
            <Layer
  checked={layers.bsi}
  label="Bare Soil Index"
  color="#c59755"
  onChange={(visible) =>
    toggleLayer("bsi", visible)
  }
/>
          </Panel>

          <Panel title="Environment">
            <Layer
  checked={layers.lst}
  label="LST"
  color="#dd694b"
  onChange={(visible) =>
    toggleLayer("lst", visible)
  }
/>
          </Panel>


          <Panel title="Air Environment">

            <Layer
              checked={layers.airPollution}
              label="Air Pollution"
              color="#e6550d"
              onChange={(visible) =>
                toggleLayer("airPollution", visible)
              }
            />

            <Layer
              checked={layers.apsi}
              label="APSI"
              color="#cb181d"
              onChange={(visible) =>
                toggleLayer("apsi", visible)
              }
            />

          </Panel>


          <Panel title="Water Environment">

  <Layer
  checked={layers.drainage}
  label="Drainage"
  color="#2196f3"
  onChange={(visible) =>
    toggleLayer("drainage", visible)
  }
/>

<Layer
  checked={layers.watershed}
  label="Watershed"
  color="#4ea3d8"
  onChange={(visible) =>
    toggleLayer("watershed", visible)
  }
/>

  <Layer
    checked={layers.drainageDensity}
    label="Drainage Density"
    color="#3f8fc5"
    onChange={(visible) => toggleLayer("drainageDensity", visible)}
  />
  <Layer
    checked={layers.turbidity}
    label="Turbidity Index (2025)"
    color="#fe9929"
    onChange={(visible) => toggleLayer("turbidity", visible)}
  />
  <Layer
    checked={layers.waterShrinkage}
    label="Waterbody Shrinkage (2025)"
    color="#08519c"
    onChange={(visible) => toggleLayer("waterShrinkage", visible)}
  />
</Panel>

          <Panel title="Soil Environment">

  <Layer
    checked={layers.soilType}
    label="Soil Type"
    color="#a67c52"
    onChange={(visible) =>
      toggleLayer("soilType", visible)
    }
  />

  <Layer
    checked={layers.soilErosion}
    label="Soil Erosion"
    color="#e31a1c"
    onChange={(visible) =>
      toggleLayer("soilErosion", visible)
    }
  />


</Panel>

        
        </aside>

        <section className="map-stage">

          <MapView
  mode={mode}
  layers={layers}
  year={year}
  baseMapType={baseMapType}

  onLulcLegendChange={
    setLulcLegend
  }

  onNdviLegendChange={
    setNdviLegend
  }

  onFeatureSelect={
    setSelectedFeature
  }

  selectedFeature={
    selectedFeature
  }

  selectedSearchResult={
  selectedSearchResult
  }

  environmentPoint={environmentPoint}

environmentPickMode={environmentPickMode}

onEnvironmentPointSelect={
  handleEnvironmentPointSelect
}

hotspotMode={hotspotMode}

hotspotClassification={
  hotspotClassification
}

hotspotSeverity={
  hotspotSeverity
}

hotspotGridData={
  hotspotGridData
}

hotspotRasterData={
  hotspotRasterData
}

hotspotDisplayFilter={
  hotspotDisplayFilter
}

/>

{/* ====================================================
    CHANGE HOTSPOT MAP LEGEND
==================================================== */}

{hotspotMode &&
  hotspotRasterData?.status === "ok" && (

    <div className="hotspot-map-legend">

  <div className="hotspot-map-legend-title">
    PIXEL CHANGE SURFACE
  </div>

  <div className="hotspot-map-legend-subtitle">
    {hotspotMetric.toUpperCase()} · {hotspotBaselineYear} → {year}
  </div>


  <div className="hotspot-map-legend-section">

    <span className="hotspot-map-legend-label">
      ENVIRONMENTAL CHANGE
    </span>


    <div className="hotspot-map-legend-row">
      <i className="hotspot-raster-class class-1" />
      <span>High Hotspot</span>
    </div>


    <div className="hotspot-map-legend-row">
      <i className="hotspot-raster-class class-2" />
      <span>Moderate Hotspot</span>
    </div>


    <div className="hotspot-map-legend-row">
      <i className="hotspot-raster-class class-3" />
      <span>Low Hotspot</span>
    </div>


    <div className="hotspot-map-legend-row">
      <i className="hotspot-raster-class class-4" />
      <span>Stable</span>
    </div>


    <div className="hotspot-map-legend-row">
      <i className="hotspot-raster-class class-5" />
      <span>Low Improvement</span>
    </div>


    <div className="hotspot-map-legend-row">
      <i className="hotspot-raster-class class-6" />
      <span>Moderate Improvement</span>
    </div>


    <div className="hotspot-map-legend-row">
      <i className="hotspot-raster-class class-7" />
      <span>High Improvement</span>
    </div>

  </div>


  <div className="hotspot-map-legend-note">
    Pixel-level change classification
  </div>

</div>

)}


{selectedFeature &&
 selectedFeatureMeta && (

  <div
  className="feature-inspector"
  style={{
    "--feature-accent":
      selectedFeatureMeta.accent
  }}
>

    <div className="feature-inspector-accent" />

    <div className="feature-inspector-header">

      <div className="feature-inspector-heading">

        <div className="feature-inspector-kicker">
          {selectedFeatureMeta.category}
        </div>

        <div className="feature-inspector-title">
          {selectedFeatureMeta.title}
        </div>

        {selectedFeatureMeta.subtitle && (
          <div className="feature-inspector-subtitle">
            {selectedFeatureMeta.subtitle}
          </div>
        )}

      </div>


      <button
        className="feature-inspector-close"
        onClick={() =>
          setSelectedFeature(null)
        }
        aria-label="Close feature inspector"
      >
        ×
      </button>

    </div>

    {selectedFeature.layerId ===
  "present-mining-lease-fill" && (

  <button
    type="button"
    className="lease-assessment-button"
    onClick={
      handleAssessSelectedLease
    }
  >
    Assess This Lease
  </button>

)}

    <div className="feature-inspector-section-label">
  ATTRIBUTES
</div>


    <div className="feature-inspector-body">

      {getFeatureFields(
        selectedFeature
      ).map(
        ([label, value]) => (

          <div
            className="feature-inspector-row"
            key={label}
          >

            <span className="feature-inspector-label">
              {label}
            </span>

            <span className="feature-inspector-value">
              {value}
            </span>

          </div>

        )
      )}

    </div>


    <div className="feature-inspector-location">

      <div className="feature-inspector-section-label">
  LOCATION
</div>

      <div className="feature-inspector-coordinates">

        <div>
          <span>LAT</span>

          <strong>
            {selectedFeature.coordinates.lat.toFixed(
              6
            )}
          </strong>
        </div>

        <div>
          <span>LON</span>

          <strong>
            {selectedFeature.coordinates.lng.toFixed(
              6
            )}
          </strong>
        </div>

      </div>

    </div>

  </div>

)}

          <div className="map-heading">
            <strong>
              {mode === "3d"
                ? "3D Environment Explorer"
                : "2D Spatial Explorer"}
            </strong>

            <span>Selected year: {year}</span>
          </div>

        </section>

        <aside className="right-panel">

          <div className="map-search">

  <div className="map-search-input-row">

    <input
      type="text"
      value={searchQuery}

      onChange={(event) =>
        setSearchQuery(
          event.target.value
        )
      }

      onKeyDown={
        handleSearchKeyDown
      }

      placeholder="Search mine, road, taluk..."
    />

    <button
      type="button"
      onClick={handleSearch}
      disabled={searchLoading}
    >
      {searchLoading
        ? "..."
        : "Search"}
    </button>

  </div>


  {searchError && (
    <div className="map-search-message">
      {searchError}
    </div>
  )}


  {searchResults.length > 0 && (

    <div className="map-search-results">

      {searchResults.map(
        (result, index) => (

          <button
  type="button"
  className="map-search-result"

  key={`${result.category}-${result.feature_id}-${index}`}

  onClick={() =>
    handleSearchResultClick(result)
  }
>

            <div className="map-search-result-top">

              <span className="map-search-result-type">
                {getSearchCategoryLabel(
                  result.category
                )}
              </span>

            </div>


            <div className="map-search-result-title">
              {result.title}
            </div>


            {result.subtitle && (
              <div className="map-search-result-subtitle">
                {result.subtitle}
              </div>
            )}

          </button>

        )
      )}

    </div>

  )}

</div>

{/* ====================================================
    SCENARIO / WHAT-IF MODE
==================================================== */}

{scenarioMode && scenarioAssessment && (

  <div className="scenario-panel">

    <div className="scenario-panel-header">

      <div>

        <div className="scenario-panel-kicker">
          SCENARIO / WHAT-IF
        </div>

        <div className="scenario-panel-subtitle">
          Simulated environmental risk
        </div>

      </div>


      <button
  type="button"
  className="scenario-reset-button"
  onClick={() => {

    setScenarioValues({
      air: 0,
      vegetation: 0,
      soil: 0,
      water: 0,
      mining: 0
    });

    setScenarioPreset(null);

  }}
>
  Clear Scenario
</button>

    </div>

    {/* ==================================================
    SCENARIO PRESETS
================================================== */}

<div className="scenario-presets">

  <button
  type="button"
  className={
    scenarioPreset === "restoration"
      ? "active"
      : ""
  }
  onClick={() => {

    setScenarioValues({
      air: 0,
      vegetation: -1.5,
      soil: -1.0,
      water: -0.5,
      mining: 0
    });

    setScenarioPreset(
      "restoration"
    );

  }}
>
  Restoration
</button>


  <button
  type="button"
  className={
    scenarioPreset === "pollution"
      ? "active"
      : ""
  }
  onClick={() => {

    setScenarioValues({
      air: -1.5,
      vegetation: 0,
      soil: 0,
      water: 0,
      mining: 0
    });

    setScenarioPreset(
      "pollution"
    );

  }}
>
  Pollution Control
</button>


  <button
  type="button"
  className={
    scenarioPreset === "mining"
      ? "active"
      : ""
  }
  onClick={() => {

    setScenarioValues({
      air: 0.5,
      vegetation: 1.0,
      soil: 1.0,
      water: 0.5,
      mining: 2.0
    });

    setScenarioPreset(
      "mining"
    );

  }}
>
  Mining Expansion
</button>

</div>


    <div className="scenario-summary-grid">

      <div>

        <span>
          CURRENT GIS RISK
        </span>

        <strong>
          {scenarioAssessment.baselinePercent != null
            ? `${scenarioAssessment.baselinePercent}%`
            : "—"}
        </strong>

        <small>
          {situationAssessment?.overallRisk?.label || "—"}
        </small>

      </div>


      <div>

        <span>
          SCENARIO RISK
        </span>

        <strong>
          {scenarioAssessment.percent != null
            ? `${scenarioAssessment.percent}%`
            : "—"}
        </strong>

        <small>
          {scenarioAssessment.label}
        </small>

      </div>

    </div>


    <div className="scenario-change">

      <span>
        RISK CHANGE
      </span>

      <strong>

        {scenarioAssessment.differencePercent != null
          ? `${
              scenarioAssessment.differencePercent > 0
                ? "+"
                : ""
            }${scenarioAssessment.differencePercent}%`
          : "—"}

      </strong>

    </div>

    {/* ==================================================
    SCENARIO DOMAIN CONTROLS
================================================== */}

<div className="scenario-controls">

  {[
    {
      key: "air",
      label: "Air Risk"
    },
    {
      key: "vegetation",
      label: "Vegetation Risk"
    },
    {
      key: "soil",
      label: "Soil / Land Risk"
    },
    {
      key: "water",
      label: "Water Sensitivity"
    },
    {
      key: "mining",
      label: "Mining Pressure"
    }
  ].map((item) => {

    const value =
      scenarioValues[item.key];

    return (

      <div
        className="scenario-control-row"
        key={item.key}
      >

        <div className="scenario-control-top">

          <span>
            {item.label}
          </span>

          <strong
            className={
              value > 0
                ? "scenario-worse"
                : value < 0
                  ? "scenario-better"
                  : ""
            }
          >
            {value > 0 ? "+" : ""}
            {value.toFixed(1)}
          </strong>

        </div>


        <input
          type="range"

          min="-2"
          max="2"
          step="0.5"

          value={value}

          onChange={(event) => {

            const nextValue =
              Number(
                event.target.value
              );

            setScenarioValues(
              (current) => ({
                ...current,
                [item.key]:
                  nextValue
              })
            );

            setScenarioPreset(null);

          }}
        />


        <div className="scenario-control-scale">

          <span>
            Improve
          </span>

          <span>
            No change
          </span>

          <span>
            Worsen
          </span>

        </div>

      </div>

    );

  })}

</div>

{/* ==================================================
    CURRENT VS SCENARIO DOMAIN COMPARISON
================================================== */}

<div className="scenario-domain-comparison">

  <div className="scenario-domain-header">

    <span>DOMAIN</span>
    <span>CURRENT</span>
    <span>SCENARIO</span>
    <span>CHANGE</span>

  </div>


  {scenarioAssessment.domains.map(
    (domain) => {

      const currentScore =
        domain.score;

      const scenarioScore =
        domain.scenarioScore;

      const change =
        Number.isFinite(currentScore) &&
        Number.isFinite(scenarioScore)
          ? scenarioScore -
            currentScore
          : null;


      return (

        <div
          className="scenario-domain-row"
          key={domain.label}
        >

          <span>
            {domain.label}
          </span>


          <strong>
            {Number.isFinite(currentScore)
              ? currentScore.toFixed(2)
              : "—"}
          </strong>


          <strong>
            {Number.isFinite(scenarioScore)
              ? scenarioScore.toFixed(2)
              : "—"}
          </strong>


          <strong
            className={
              change > 0
                ? "scenario-worse"
                : change < 0
                  ? "scenario-better"
                  : ""
            }
          >

            {change != null
              ? `${
                  change > 0
                    ? "+"
                    : ""
                }${change.toFixed(2)}`
              : "—"}

          </strong>

        </div>

      );

    }
  )}

</div>

{/* ==================================================
    SCENARIO INTERPRETATION
================================================== */}

<div
  className={`scenario-interpretation ${
    scenarioAssessment.differencePercent > 2
      ? "worse"
      : scenarioAssessment.differencePercent < -2
        ? "better"
        : "stable"
  }`}
>

  <span>
    SCENARIO INTERPRETATION
  </span>


  <strong>

    {scenarioAssessment.percent == null
      ? situationAssessment?.overallRisk?.label
      : scenarioAssessment.differencePercent > 2
      ? "Environmental risk increases"
      : scenarioAssessment.differencePercent < -2
        ? "Environmental risk decreases"
        : "No significant overall change"}

  </strong>


  <p>

    {scenarioAssessment.percent == null
      ? "No mapped GIS data is available at this location, so a scenario cannot be calculated."
      : scenarioAssessment.differencePercent > 2
      ? `The simulated scenario increases overall GIS environmental risk by ${scenarioAssessment.differencePercent} percentage points compared with the current condition.`
      : scenarioAssessment.differencePercent < -2
        ? `The simulated scenario reduces overall GIS environmental risk by ${Math.abs(
            scenarioAssessment.differencePercent
          )} percentage points compared with the current condition.`
        : "The simulated changes do not produce a significant change in the overall GIS environmental risk."}

  </p>

</div>

{/* ==================================================
    SCENARIO DOMAIN IMPACT
================================================== */}

{scenarioDomainImpact && (

  <div className="scenario-impact-grid">


    <div className="scenario-impact-item better">

      <span>
        BIGGEST IMPROVEMENT
      </span>

      <strong>
        {scenarioDomainImpact.biggestImprovement
          ? scenarioDomainImpact.biggestImprovement.label
          : "None"}
      </strong>

      <small>

        {scenarioDomainImpact.biggestImprovement
          ? `${scenarioDomainImpact.biggestImprovement.change.toFixed(2)} risk score`
          : "No domain improvement"}

      </small>

    </div>


    <div className="scenario-impact-item worse">

      <span>
        BIGGEST WORSENING
      </span>

      <strong>
        {scenarioDomainImpact.biggestWorsening
          ? scenarioDomainImpact.biggestWorsening.label
          : "None"}
      </strong>

      <small>

        {scenarioDomainImpact.biggestWorsening
          ? `+${scenarioDomainImpact.biggestWorsening.change.toFixed(2)} risk score`
          : "No domain worsening"}

      </small>

    </div>


  </div>

)}

{/* ==================================================
    SCENARIO ASSUMPTIONS
================================================== */}

<div className="scenario-assumptions">

  <div className="scenario-assumptions-title">
    SCENARIO ASSUMPTIONS
  </div>

  <p>
    Scenario adjustments represent hypothetical changes
    to the five GIS environmental risk domains.
  </p>

  <p>
    Values do not modify the underlying raster,
    vector, API or historical datasets.
  </p>

  <p>
    The resulting scenario risk is a decision-support
    simulation based on the existing domain weights
    and risk model.
  </p>

  <p>
    Scenario results should not be interpreted as
    environmental forecasts or statutory predictions.
  </p>

</div>

    <div className="scenario-note">

      Scenario values are simulated only.
      Live GIS and environmental data are unchanged.

    </div>

  </div>

)}

{/* ====================================================
    DATA PROVENANCE PANEL
==================================================== */}

{showProvenance && (

  <div className="provenance-panel">

    <div className="provenance-header">

      <div>
        <div className="provenance-kicker">
          DATA PROVENANCE
        </div>

        <strong>
          {provenanceInfo.dataset}
        </strong>
      </div>

      <button
        type="button"
        onClick={() =>
          setShowProvenance(false)
        }
      >
        ×
      </button>

    </div>


    <div className="provenance-grid">

      <div>
        <span>METRIC</span>
        <strong>
          {provenanceInfo.metric}
        </strong>
      </div>

      <div>
        <span>PERIOD</span>
        <strong>
          {provenanceInfo.baselineYear}
          {" → "}
          {provenanceInfo.selectedYear}
        </strong>
      </div>

      <div>
        <span>SOURCE</span>
        <strong>
          {provenanceInfo.source}
        </strong>
      </div>

      <div>
        <span>PRODUCT</span>
        <strong>
          {provenanceInfo.derivedProduct}
        </strong>
      </div>

      <div>
        <span>PROCESSING</span>
        <strong>
          {provenanceInfo.processing}
        </strong>
      </div>

      <div>
        <span>CLASSIFICATION</span>
        <strong>
          {provenanceInfo.classification}
        </strong>
      </div>

      <div>
        <span>CRS</span>
        <strong>
          {provenanceInfo.crs}
        </strong>
      </div>

      <div>
        <span>RESOLUTION</span>
        <strong>
          {provenanceInfo.resolution}
        </strong>
      </div>

      <div>
        <span>DATA TYPE</span>
        <strong>
          {provenanceInfo.dataType}
        </strong>
      </div>

      <div>
        <span>DELIVERY</span>
        <strong>
          {provenanceInfo.delivery}
        </strong>
      </div>

      <div>
        <span>ALIGNMENT</span>
        <strong>
          {provenanceInfo.alignment}
        </strong>
      </div>

      <div>
        <span>STATUS</span>
        <strong>
          {provenanceInfo.status}
        </strong>
      </div>

    </div>

  </div>

)}

{/* ====================================================
    CHANGE HOTSPOT RESULT
==================================================== */}

{hotspotMode && (

  <div className="hotspot-panel">

    <div className="hotspot-panel-header">

      <div>

        <div className="hotspot-panel-kicker">
          CHANGE HOTSPOT
        </div>

        <div className="hotspot-panel-subtitle">
          {hotspotBaselineYear} → {year}
        </div>

      </div>


      <strong>
        {hotspotMetric.toUpperCase()}
      </strong>

    </div>

    {/* ====================================================
    HOTSPOT DISPLAY FILTER
==================================================== */}

<div className="hotspot-filter-control">

  <button
    type="button"
    className={
      hotspotDisplayFilter === "all"
        ? "active"
        : ""
    }
    onClick={() =>
      setHotspotDisplayFilter("all")
    }
  >
    All
  </button>


  <button
    type="button"
    className={
      hotspotDisplayFilter === "hotspots"
        ? "active"
        : ""
    }
    onClick={() =>
      setHotspotDisplayFilter("hotspots")
    }
  >
    Hotspots
  </button>


  <button
    type="button"
    className={
      hotspotDisplayFilter === "moderate-high"
        ? "active"
        : ""
    }
    onClick={() =>
      setHotspotDisplayFilter(
        "moderate-high"
      )
    }
  >
    Moderate+
  </button>


  <button
    type="button"
    className={
      hotspotDisplayFilter === "high"
        ? "active"
        : ""
    }
    onClick={() =>
      setHotspotDisplayFilter("high")
    }
  >
    High
  </button>

</div>

    {/* ====================================================
    PIXEL-LEVEL CHANGE AREA SUMMARY
==================================================== */}

{hotspotRasterLoading && (

  <div className="hotspot-message">
    Calculating pixel-level change...
  </div>

)}


{hotspotRasterError && (

  <div className="hotspot-message hotspot-error">
    {hotspotRasterError}
  </div>

)}


{!hotspotRasterLoading &&
  !hotspotRasterError &&
  hotspotRasterSummary && (

    <div className="hotspot-area-summary">

      <div className="hotspot-area-summary-title">
        PIXEL-LEVEL CHANGE SUMMARY
      </div>


      {/* ================================================
          PRIMARY AREA SUMMARY
      ================================================= */}

      <div className="hotspot-pixel-area-grid">

        <div className="hotspot-pixel-area-card hotspot">

          <span>
            HOTSPOT AREA
          </span>

          <strong>
            {hotspotRasterSummary.hotspotArea.toLocaleString(
              "en-IN",
              {
                maximumFractionDigits: 0
              }
            )}
          </strong>

          <small>
            hectares
          </small>

        </div>


        <div className="hotspot-pixel-area-card stable">

          <span>
            STABLE AREA
          </span>

          <strong>
            {hotspotRasterSummary.stableArea.toLocaleString(
              "en-IN",
              {
                maximumFractionDigits: 0
              }
            )}
          </strong>

          <small>
            hectares
          </small>

        </div>


        <div className="hotspot-pixel-area-card improvement">

          <span>
            IMPROVEMENT
          </span>

          <strong>
            {hotspotRasterSummary.improvementArea.toLocaleString(
              "en-IN",
              {
                maximumFractionDigits: 0
              }
            )}
          </strong>

          <small>
            hectares
          </small>

        </div>

      </div>


      {/* ================================================
          HOTSPOT BREAKDOWN
      ================================================= */}

      <div className="hotspot-pixel-section-title">
        ENVIRONMENTAL HOTSPOT
      </div>


      <div className="hotspot-pixel-breakdown">

        <div>
          <span className="pixel-class-dot class-1" />

          <span>
            High
          </span>

          <strong>
            {hotspotRasterSummary.highHotspot.toLocaleString(
              "en-IN",
              {
                maximumFractionDigits: 0
              }
            )} ha
          </strong>
        </div>


        <div>
          <span className="pixel-class-dot class-2" />

          <span>
            Moderate
          </span>

          <strong>
            {hotspotRasterSummary.moderateHotspot.toLocaleString(
              "en-IN",
              {
                maximumFractionDigits: 0
              }
            )} ha
          </strong>
        </div>


        <div>
          <span className="pixel-class-dot class-3" />

          <span>
            Low
          </span>

          <strong>
            {hotspotRasterSummary.lowHotspot.toLocaleString(
              "en-IN",
              {
                maximumFractionDigits: 0
              }
            )} ha
          </strong>
        </div>

      </div>


      {/* ================================================
          IMPROVEMENT BREAKDOWN
      ================================================= */}

      <div className="hotspot-pixel-section-title">
        ENVIRONMENTAL IMPROVEMENT
      </div>


      <div className="hotspot-pixel-breakdown">

        <div>
          <span className="pixel-class-dot class-7" />

          <span>
            High
          </span>

          <strong>
            {hotspotRasterSummary.highImprovement.toLocaleString(
              "en-IN",
              {
                maximumFractionDigits: 0
              }
            )} ha
          </strong>
        </div>


        <div>
          <span className="pixel-class-dot class-6" />

          <span>
            Moderate
          </span>

          <strong>
            {hotspotRasterSummary.moderateImprovement.toLocaleString(
              "en-IN",
              {
                maximumFractionDigits: 0
              }
            )} ha
          </strong>
        </div>


        <div>
          <span className="pixel-class-dot class-5" />

          <span>
            Low
          </span>

          <strong>
            {hotspotRasterSummary.lowImprovement.toLocaleString(
              "en-IN",
              {
                maximumFractionDigits: 0
              }
            )} ha
          </strong>
        </div>

      </div>

    </div>

)}

    {hotspotChangeLoading && (

      <div className="hotspot-message">
        Analysing change...
      </div>

    )}


    {hotspotChangeError && (

      <div className="hotspot-message hotspot-error">
        {hotspotChangeError}
      </div>

    )}


    {!hotspotChangeLoading &&
      !hotspotChangeError &&
      hotspotChangeData?.status === "unavailable" && (

        <div className="hotspot-message">
          Change data unavailable at this location.
        </div>

      )}


    {!hotspotChangeLoading &&
      hotspotChangeData?.status === "ok" && (

        <>

          {/* ================================================
              CHANGE CLASSIFICATION
          ================================================= */}

          {hotspotClassification && (

            <div
              className={
                `hotspot-classification ${hotspotClassification.level}`
              }
            >

              <span>
                CHANGE STATUS
              </span>

              <strong>
                {hotspotClassification.label}
              </strong>

              <p>
                {hotspotClassification.description}
              </p>

            </div>

          )}


          {/* ================================================
              HOTSPOT SEVERITY
          ================================================= */}

          {hotspotSeverity && (

            <div
              className={
                `hotspot-severity ${hotspotSeverity.level}`
              }
            >

              <span>
                HOTSPOT SEVERITY
              </span>

              <strong>
                {hotspotSeverity.label}
              </strong>

              <small>
                Absolute class change:{" "}
                {hotspotChangeData.absolute_change}
              </small>

            </div>

          )}


          {/* ================================================
              WATCHLIST ACTION
          ================================================= */}

          <div className="watchlist-action">

            <button
  type="button"
  className="watchlist-add-button"
  onClick={addCurrentHotspotToWatchlist}
>
  + Add to Watchlist
</button>

          </div>


          {/* ================================================
              BASELINE / SELECTED / CHANGE
          ================================================= */}

          <div className="hotspot-value-grid">

            <div>

              <span>
                {hotspotBaselineYear}
              </span>

              <strong>
                {hotspotChangeData.baseline?.value ?? "—"}
              </strong>

            </div>


            <div>

              <span>
                {year}
              </span>

              <strong>
                {hotspotChangeData.selected?.value ?? "—"}
              </strong>

            </div>


            <div>

              <span>
                CHANGE
              </span>

              <strong>
                {hotspotChangeData.change > 0
                  ? "+"
                  : ""}

                {hotspotChangeData.change}
              </strong>

            </div>

          </div>


          <div className="hotspot-effect">

            <span>
              ENVIRONMENTAL EFFECT
            </span>

            <strong>
              {hotspotChangeData.environmental_effect}
            </strong>

          </div>


          <div className="hotspot-strength">

            <span>
              CHANGE STRENGTH
            </span>

            <strong>
              {hotspotChangeData.hotspot_strength}
            </strong>

          </div>


          <div className="hotspot-location">

            Selected point:{" "}

            {environmentPoint.latitude.toFixed(4)},
            {" "}
            {environmentPoint.longitude.toFixed(4)}

          </div>

        </>

      )}

  </div>

)}


{/* ====================================================
    WATCHLIST / INSPECTION MANAGEMENT
==================================================== */}

{watchlistOpen && (

  <div className="watchlist-panel">

    <div className="watchlist-panel-header">

      <div>

        <div className="watchlist-panel-kicker">
          INSPECTION WATCHLIST
        </div>

        <div className="watchlist-panel-subtitle">
          {watchlistItems.length} saved location
          {watchlistItems.length === 1
            ? ""
            : "s"}
        </div>

      </div>


      <div className="watchlist-header-actions">

  {watchlistItems.length > 0 && (

    <button
      type="button"
      className="watchlist-export-button"
      onClick={exportWatchlistToCsv}
    >
      Export CSV
    </button>

  )}

  <button
    type="button"
    className="watchlist-close-button"
    onClick={() =>
      setWatchlistOpen(false)
    }
  >
    ×
  </button>

</div>

    </div>


    {watchlistItems.length === 0 && (

      <div className="watchlist-empty">

        No locations added.

        <small>
          Select a hotspot location and use{" "}
          <strong>Add to Watchlist</strong>.
        </small>

      </div>

    )}


    {watchlistItems.length > 0 && (

      <div className="watchlist-items">

        {watchlistItems.map(
          (item) => (

            <div
              className="watchlist-item"
              key={item.id}
            >

              <div className="watchlist-item-top">

                <div>

                  <strong>
                    {item.metric}
                  </strong>

                  <span>
                    {item.baselineYear}
                    {" → "}
                    {item.year}
                  </span>

                </div>


                <span
                  className={
                    `watchlist-severity ${
                      String(item.severity)
                        .toLowerCase()
                        .replaceAll(" ", "-")
                    }`
                  }
                >
                  {item.severity}
                </span>

              </div>


              <div className="watchlist-status-line">
                {item.status}
              </div>


              <div className="watchlist-coordinates">
  {item.latitude.toFixed(5)},
  {" "}
  {item.longitude.toFixed(5)}
</div>

<button
  type="button"
  className="watchlist-view-button"
  onClick={() =>
    focusWatchlistItem(item)
  }
>
  View on Map
</button>


{item.createdAt && (

  <div className="watchlist-saved-time">

    Saved{" "}

    {new Date(
      item.createdAt
    ).toLocaleString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      }
    )}

  </div>

)}


<div className="watchlist-change">

  <span>
    CHANGE
  </span>

                <strong>
                  {Number(item.change) > 0
                    ? "+"
                    : ""}

                  {item.change}
                </strong>

              </div>


              <label className="watchlist-field">

                <span>
                  INSPECTION STATUS
                </span>

                <select
                  value={
                    item.inspectionStatus
                  }
                  onChange={(event) =>
                    updateWatchlistStatus(
                      item.id,
                      event.target.value
                    )
                  }
                >

                  <option value="Open">
                    Open
                  </option>

                  <option value="Monitoring">
                    Monitoring
                  </option>

                  <option value="Closed">
                    Closed
                  </option>

                </select>

              </label>


              <label className="watchlist-field">

                <span>
                  INSPECTION NOTE
                </span>

                <textarea
                  value={item.note}
                  placeholder="Add short inspection note..."
                  onChange={(event) =>
                    updateWatchlistNote(
                      item.id,
                      event.target.value
                    )
                  }
                />

              </label>


              <button
                type="button"
                className="watchlist-remove-button"
                onClick={() =>
                  removeWatchlistItem(
                    item.id
                  )
                }
              >
                Remove
              </button>

            </div>

          )
        )}

      </div>

    )}

  </div>

)}

{leaseAssessmentTarget && (

  <div className="lease-assessment-header">

    <div className="lease-assessment-header-top">

      <div>

        <div className="lease-assessment-kicker">
          LEASE ENVIRONMENTAL ASSESSMENT
        </div>

        <div className="lease-assessment-name">
          {leaseAssessmentTarget.mineName}
        </div>

      </div>

      <button
        type="button"
        className="lease-assessment-clear"
        onClick={() =>
          setLeaseAssessmentTarget(null)
        }
      >
        Clear
      </button>

    </div>


    <div className="lease-assessment-meta">

      {leaseAssessmentTarget.mineCode && (
        <div>
          <span>MINE CODE</span>
          <strong>
            {leaseAssessmentTarget.mineCode}
          </strong>
        </div>
      )}

      {leaseAssessmentTarget.mineral && (
        <div>
          <span>MINERAL</span>
          <strong>
            {leaseAssessmentTarget.mineral}
          </strong>
        </div>
      )}

      {leaseAssessmentTarget.leaseHolder && (
        <div className="wide">
          <span>LEASE HOLDER</span>
          <strong>
            {leaseAssessmentTarget.leaseHolder}
          </strong>
        </div>
      )}

      {leaseAssessmentTarget.leaseArea != null && (
        <div>
          <span>LEASE AREA</span>
          <strong>
  {Number(
    leaseAssessmentTarget.leaseArea
  ).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })} ha
</strong>
        </div>
      )}

    </div>


    <div className="lease-assessment-location">

      Assessment point:{" "}

      <strong>
        {leaseAssessmentTarget.latitude.toFixed(5)},
        {" "}
        {leaseAssessmentTarget.longitude.toFixed(5)}
      </strong>

    </div>


    <div className="lease-assessment-note">
      Environmental assessment is currently based on
      the selected mining lease centroid.
    </div>

  </div>

)}

{leaseAssessmentTarget && (

  <div className="lease-assessment-summary">

    <div className="lease-assessment-summary-title">
      LEASE ASSESSMENT SUMMARY
    </div>


    {(
      environmentLoading ||
      environmentContextLoading ||
      spatialSampleLoading
    ) && (

      <div className="lease-assessment-loading">
        Calculating lease environmental assessment...
      </div>

    )}


    {!environmentLoading &&
      !environmentContextLoading &&
      !spatialSampleLoading &&
      situationAssessment && (

      <>

        <div className="lease-assessment-status-grid">

          <div
            className={
              `lease-assessment-status-card current-situation ${
                situationAssessment.level || "unknown"
              }`
            }
          >

            <span>
              CURRENT SITUATION
            </span>

            <strong
  className={`situation-text ${
    situationAssessment.level || "unknown"
  }`}
>
  {situationAssessment.status}
</strong>

            <small>
              Situation score{" "}
              {situationAssessment.score}
            </small>

          </div>


          <div
            className={
              `lease-assessment-status-card gis-risk ${situationAssessment.overallRisk?.level || "unknown"}`
            }
          >

            <span>
              GIS ENVIRONMENTAL RISK
            </span>

            <strong
  className={`risk-text ${
    situationAssessment.overallRisk?.level || "unknown"
  }`}
>
  {situationAssessment.overallRisk?.label ||
    "Unavailable"}
</strong>

            <small>
              {
                situationAssessment
                  .overallRisk
                  ?.percent != null
                  ? `${situationAssessment.overallRisk.percent}% risk score`
                  : "Risk unavailable"
              }
            </small>

          </div>

        </div>


        {situationAssessment.keyRiskDrivers?.length > 0 && (

          <div className="lease-assessment-drivers">

            <div className="lease-assessment-subtitle">
              KEY RISK DRIVERS
            </div>

            {
              situationAssessment
                .keyRiskDrivers
                .map(
                  (driver) => (

                    <div
                      className="lease-assessment-driver-row"
                      key={driver.label}
                    >

                      <div className="lease-assessment-driver-rank">
                        {driver.rank}
                      </div>

                      <div className="lease-assessment-driver-info">

                        <strong>
                          {driver.label}
                        </strong>

                        <small>
                          {driver.value}
                        </small>

                      </div>

                      <span
                        className={
                          `risk-${driver.risk?.level || "unknown"}`
                        }
                      >
                        {
                          driver.risk?.label ||
                          "Unavailable"
                        }
                      </span>

                    </div>

                  )
                )
            }

          </div>

        )}

        {/* =========================================
    ACTION GUIDANCE
========================================= */}

{situationAssessment.actionGuidance?.length > 0 && (

  <div className="assessment-action-section">

    <div className="lease-assessment-subtitle">
      ACTION GUIDANCE
    </div>

    {situationAssessment.actionGuidance.map(
      (item, index) => (

        <div
          className="assessment-action-row"
          key={`${item.domain}-${index}`}
        >

          <div className="assessment-action-top">

            <span>
              {item.domain}
            </span>

            <strong
              className={
                item.priority === "Critical"
                  ? "action-critical"
                  : item.priority === "High"
                    ? "action-high"
                    : "action-routine"
              }
            >
              {item.priority}
            </strong>

          </div>

          <p>
            {item.action}
          </p>

          <small>
            {item.detail}
          </small>

        </div>

      )
    )}

  </div>

)}

{managementInterpretation && (

  <div className="lease-management-interpretation">

    <div className="lease-assessment-subtitle">
      MANAGEMENT INTERPRETATION
    </div>

    <div className="management-interpretation-header">

      <span>
        Monitoring Priority
      </span>

      <strong
        className={`management-priority ${managementInterpretation.priority.toLowerCase()}`}
      >
        {managementInterpretation.priority}
      </strong>

    </div>

    <p>
      {managementInterpretation.text}
    </p>

    <small>
      {managementInterpretation.recommendation}
    </small>

  </div>

)}


        {situationAssessment.assessmentCoverage && (

          <div className="lease-assessment-coverage">

            <span>
              DATA COVERAGE
            </span>

            <strong>
              {
                situationAssessment
                  .assessmentCoverage
                  .percent
              }%
            </strong>

            <small>
              {
                situationAssessment
                  .assessmentCoverage
                  .confidence
              }{" "}
              confidence
            </small>

          </div>

        )}


        <div className="lease-assessment-summary-note">

          Assessment year:{" "}
          <strong>{year}</strong>

          {" · "}

          Centroid-based lease assessment

        </div>

      </>

    )}

  </div>

)}

{/* ====================================================
    LIVE ENVIRONMENT
==================================================== */}

<div className="environment-panel">

  <div className="environment-header">

    <div>

      <div className="environment-kicker">
        LIVE ENVIRONMENT
      </div>

      <div className="environment-subtitle">
        Model-derived conditions
      </div>

    </div>


    <button
  type="button"
  className="environment-refresh"

  onClick={() => {

    loadEnvironmentData(
      environmentPoint
    );

    loadEnvironmentContext(
      environmentPoint
    );

    loadSpatialSample(
      environmentPoint,
      year
    );

  }}

  disabled={environmentLoading}
  title="Refresh environmental data"
>
  ↻
</button>

  </div>


  {environmentLoading && !environmentData && (

    <div className="environment-message">
      Loading environmental data...
    </div>

  )}


  {environmentError && (

    <div className="environment-message environment-error">
      {environmentError}
    </div>

  )}


  {environmentData && (

    <>

    <div className="environment-location">

  <div className="environment-location-info">

    <span>
      ENVIRONMENT POINT
    </span>

    <strong>
      {environmentPoint.latitude.toFixed(4)},
      {" "}
      {environmentPoint.longitude.toFixed(4)}
    </strong>

  </div>


  <div className="environment-location-actions">

  <button
  type="button"

  className={
    environmentPickMode
      ? "environment-location-button active"
      : "environment-location-button"
  }

  onClick={() =>
    setEnvironmentPickMode(
      (previous) => !previous
    )
  }
>

  {environmentPickMode
    ? "Click Map..."
    : "Select Map Location"}

</button>

    <button
      type="button"

      className={
        environmentPickMode
          ? "environment-location-button active"
          : "environment-location-button"
      }

      onClick={() => {

  // Clear data belonging to the previous location
  setEnvironmentData(null);
  setEnvironmentContext(null);
  setSpatialSample(null);
  setGisRiskTrend([]);

  // Clear previous refresh timestamp
  setEnvironmentLastUpdated(null);

  // Clear previous errors
  setEnvironmentError("");
  setEnvironmentContextError("");
  setSpatialSampleError("");
  setGisRiskTrendError("");

  // Reset to study-area centre
  setEnvironmentPoint(
    DEFAULT_ENV_POINT
  );

  setEnvironmentPickMode(
    false
  );

}}
    >

      Reset

    </button>

  </div>

</div>

{/* ====================================================
    LIVE ENVIRONMENT ACCORDION CARDS
==================================================== */}

<div className="environment-quick-cards">

  {/* ==================================================
      LOCATION CONTEXT
  ================================================== */}

  <div className="environment-accordion-item">

    <button
      type="button"
      className={
        environmentPopup === "location"
          ? "environment-quick-card active"
          : "environment-quick-card"
      }
      onClick={() =>
        setEnvironmentPopup((current) =>
          current === "location"
            ? null
            : "location"
        )
      }
    >

      <div className="environment-quick-card-top">
        <span>LOCATION CONTEXT</span>
        <strong>
          {environmentPopup === "location"
            ? "Close ↑"
            : "View ↓"}
        </strong>
      </div>

      <div className="environment-quick-card-value">
        {environmentContext?.administrative?.taluk ||
          "Location context"}
      </div>

      <div className="environment-quick-card-subtitle">
        {environmentContext?.administrative?.district ||
          "Spatial context unavailable"}
      </div>

    </button>

    {environmentPopup === "location" && (

      <div className="environment-inline-popup">

        {environmentContextLoading && !environmentContext && (
          <div className="environment-message">
            Loading location context...
          </div>
        )}

        {environmentContextError && (
          <div className="environment-message environment-error">
            {environmentContextError}
          </div>
        )}

        {environmentContext && (
          <>
            <div className="inline-context-grid">

              <div className="inline-data-box">
                <span>TALUK</span>
                <strong>
                  {environmentContext.administrative?.taluk || "—"}
                </strong>
              </div>

              <div className="inline-data-box">
                <span>DISTRICT</span>
                <strong>
                  {environmentContext.administrative?.district || "—"}
                </strong>
              </div>

              <div className="inline-data-box">
                <span>WATERSHED</span>
                <strong>
                  {environmentContext.watershed?.hybas_id
                    ? `HYBAS ${environmentContext.watershed.hybas_id}`
                    : "—"}
                </strong>
              </div>

              <div className="inline-data-box">
                <span>HYDROLOGICAL ORDER</span>
                <strong>
                  {environmentContext.watershed?.order ?? "—"}
                </strong>
              </div>

            </div>

            <div className="inline-proximity">
              <span>NEAREST MINE</span>
              <strong>
                {environmentContext.nearest_mine?.name ||
                  "No mine found"}
              </strong>
              <small>
                {[
                  environmentContext.nearest_mine?.mineral,
                  environmentContext.nearest_mine?.lease_status
                    ? `${environmentContext.nearest_mine.lease_status} lease`
                    : null
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
              {environmentContext.nearest_mine?.distance_km != null && (
                <b>
                  {environmentContext.nearest_mine.distance_km} km away
                </b>
              )}
            </div>

            <div className="inline-proximity">
              <span>NEAREST ROAD</span>
              <strong>
                {environmentContext.nearest_road?.name || "—"}
              </strong>
              <small>
                {environmentContext.nearest_road?.class || ""}
              </small>
              {environmentContext.nearest_road?.distance_km != null && (
                <b>
                  {environmentContext.nearest_road.distance_km} km away
                </b>
              )}
            </div>

            <div className="inline-proximity">
              <span>NEAREST RAILWAY</span>
              <strong>
                {environmentContext.nearest_railway?.name || "—"}
              </strong>
              {environmentContext.nearest_railway?.distance_km != null && (
                <b>
                  {environmentContext.nearest_railway.distance_km} km away
                </b>
              )}
            </div>

            <div className="inline-proximity">

  <span>
    NEAREST DRAINAGE
  </span>


  <strong>

    {environmentContext
      ?.nearest_drainage
      ?.distance_km != null
      ? `${
          environmentContext
            .nearest_drainage
            .distance_km
        } km away`
      : "—"}

  </strong>


  {environmentContext
    ?.nearest_drainage
    ?.order != null && (

    <small>

      Drainage Order{" "}

      {
        environmentContext
          .nearest_drainage
          .order
      }

    </small>

  )}


  {environmentContext
    ?.nearest_drainage
    ?.segment_length_km != null && (

    <b>

      Segment length:{" "}

      {
        environmentContext
          .nearest_drainage
          .segment_length_km
      } km

    </b>

  )}

</div>
          </>
        )}

      </div>

    )}

  </div>


  {/* ==================================================
      WEATHER
  ================================================== */}

  <div className="environment-accordion-item">

    <button
      type="button"
      className={
        environmentPopup === "weather"
          ? "environment-quick-card active"
          : "environment-quick-card"
      }
      onClick={() =>
        setEnvironmentPopup((current) =>
          current === "weather"
            ? null
            : "weather"
        )
      }
    >

      <div className="environment-quick-card-top">
        <span>WEATHER</span>
        <strong>
          {environmentPopup === "weather"
            ? "Close ↑"
            : "View ↓"}
        </strong>
      </div>

      <div className="environment-quick-card-value">
        {environmentData?.weather?.temperature ?? "—"}
        {environmentData?.weather?.temperature_unit || "°C"}
      </div>

      <div className="environment-quick-card-subtitle">
        {environmentData?.weather?.condition ||
          "Weather unavailable"}
      </div>

    </button>

    {environmentPopup === "weather" && environmentData && (

      <div className="environment-inline-popup">

        <div className="inline-weather-main">

          <div className="inline-big-value">
            {environmentData.weather.temperature}
            <small>
              {environmentData.weather.temperature_unit}
            </small>
          </div>

          <div>
            <strong>
              {environmentData.weather.condition}
            </strong>
            <span>
              Feels like {environmentData.weather.apparent_temperature} °C
            </span>
          </div>

        </div>

        <div className="inline-metric-grid">

          <div>
            <span>HUMIDITY</span>
            <strong>
              {environmentData.weather.humidity}%
            </strong>
          </div>

          <div>
            <span>WIND</span>
            <strong>
              {environmentData.weather.wind_speed} km/h
            </strong>
          </div>

          <div>
            <span>WIND DIRECTION</span>
            <strong>
              {environmentData.weather.wind_direction}°
            </strong>
          </div>

          <div>
            <span>WIND GUST</span>
            <strong>
              {environmentData.weather.wind_gust} km/h
            </strong>
          </div>

          <div>
            <span>PRECIPITATION</span>
            <strong>
              {environmentData.weather.precipitation} mm
            </strong>
          </div>

          <div>
            <span>CLOUD COVER</span>
            <strong>
              {environmentData.weather.cloud_cover}%
            </strong>
          </div>

        </div>

      </div>

    )}

  </div>


  {/* ==================================================
      AIR QUALITY
  ================================================== */}

  <div className="environment-accordion-item">

    <button
      type="button"
      className={
        environmentPopup === "air"
          ? "environment-quick-card active"
          : "environment-quick-card"
      }
      onClick={() =>
        setEnvironmentPopup((current) =>
          current === "air"
            ? null
            : "air"
        )
      }
    >

      <div className="environment-quick-card-top">
        <span>AIR QUALITY</span>
        <strong>
          {environmentPopup === "air"
            ? "Close ↑"
            : "View ↓"}
        </strong>
      </div>

      <div className="environment-quick-card-value">
        AQI {environmentData?.air_quality?.us_aqi ?? "—"}
      </div>

      <div className="environment-quick-card-subtitle">
        {environmentData?.air_quality?.us_aqi_category ||
          "Air-quality unavailable"}
      </div>

    </button>

    {environmentPopup === "air" && environmentData && (

      <div className="environment-inline-popup">

        <div className="inline-aqi-main">

          <div className="inline-big-value">
            {environmentData.air_quality.us_aqi}
          </div>

          <div>
            <span>US AQI</span>
            <strong>
              {environmentData.air_quality.us_aqi_category}
            </strong>
          </div>

        </div>

        <div className="inline-metric-grid">

          <div>
            <span>PM2.5</span>
            <strong>{environmentData.air_quality.pm2_5}</strong>
            <small>µg/m³</small>
          </div>

          <div>
            <span>PM10</span>
            <strong>{environmentData.air_quality.pm10}</strong>
            <small>µg/m³</small>
          </div>

          <div>
            <span>NO₂</span>
            <strong>
              {environmentData.air_quality.nitrogen_dioxide}
            </strong>
            <small>µg/m³</small>
          </div>

          <div>
            <span>SO₂</span>
            <strong>
              {environmentData.air_quality.sulphur_dioxide}
            </strong>
            <small>µg/m³</small>
          </div>

          <div>
            <span>CO</span>
            <strong>
              {environmentData.air_quality.carbon_monoxide}
            </strong>
            <small>µg/m³</small>
          </div>

          <div>
            <span>O₃</span>
            <strong>
              {environmentData.air_quality.ozone}
            </strong>
            <small>µg/m³</small>
          </div>

        </div>

        <div className="inline-secondary-value">
          European AQI
          <strong>
            {environmentData.air_quality.european_aqi}
          </strong>
        </div>

      </div>

    )}

  </div>

</div>


      <div className="environment-source">

        Open-Meteo · API/model-derived

      </div>

    </>

  )}

</div>

{/* ==================================================
    SITUATION ASSESSMENT
================================================== */}

{situationAssessment && (

  <div className="environment-accordion-item assessment-print-wrapper">

    <button
      type="button"

      className={
        environmentPopup === "assessment"
          ? "environment-quick-card assessment-card active"
          : "environment-quick-card assessment-card"
      }

      onClick={() =>
        setEnvironmentPopup(
          (current) =>
            current === "assessment"
              ? null
              : "assessment"
        )
      }
    >

      <div className="environment-quick-card-top">

        <span>
          SITUATION ASSESSMENT
        </span>

        <strong>
          {environmentPopup === "assessment"
            ? "Close ↑"
            : "View ↓"}
        </strong>

      </div>


      <div className="assessment-summary">

        <span
          className={`assessment-status-dot ${situationAssessment.level}`}
        />

        <div>

          <div className="environment-quick-card-value">
            {situationAssessment.status}
          </div>

          <div className="environment-quick-card-subtitle">
            Situation score {situationAssessment.score}
          </div>

        </div>

      </div>

    </button>


    {environmentPopup === "assessment" && (

      <div className="environment-inline-popup">

        <div
          className={`assessment-overall ${situationAssessment.level}`}
        >

          <span>
            OVERALL STATUS
          </span>

          <strong>
            {situationAssessment.status}
          </strong>

          <small>
            Situation score: {situationAssessment.score}
          </small>

        </div>

        <button
  type="button"
  className="assessment-report-button"
  onClick={() => {
    window.print();
  }}
>
  Generate Assessment Report
</button>


        <div className="assessment-indicators">

          {situationAssessment.indicators.map(
            (indicator) => (

              <div
                className="assessment-indicator-row"
                key={indicator.label}
              >

                <span>
                  {indicator.label}
                </span>

                <strong>
                  {indicator.value}
                </strong>

              </div>

            )
          )}

        </div>

        {/* ==================================================
    GIS CONDITIONS
================================================== */}

<div className="assessment-gis-section">

  <div className="assessment-gis-header">

    <span>
      GIS CONDITIONS 
    </span>

    <strong>
      {situationAssessment.gisYear || year}
    </strong>

  </div>


  {spatialSampleLoading && (

    <div className="assessment-gis-message">
      Sampling GIS rasters...
    </div>

  )}


  {spatialSampleError && (

    <div className="assessment-gis-message error">
      {spatialSampleError}
    </div>

  )}


  {!spatialSampleLoading &&
    situationAssessment.gisIndicators?.map(
      (indicator) => (

        <div
          className="assessment-gis-row"
          key={indicator.label}
        >

          <div>

            <span>
              {indicator.label}
            </span>

            {indicator.detail && (

              <small>
                {indicator.detail}
              </small>

            )}

          </div>


          <strong>
            {indicator.value}
          </strong>

        </div>

      )
    )}

</div>


{/* ==================================================
    ENVIRONMENTAL RISK DOMAINS
================================================== */}

<div className="assessment-domain-section">

  <div className="assessment-section-label">
    ENVIRONMENTAL RISK DOMAINS
  </div>


  {situationAssessment.domainRisks?.map(
  (domain) => (

    <div
      className="assessment-domain-row"
      key={domain.label}
    >

      <div className="assessment-domain-info">

        <span>
          {domain.label}
        </span>

        <small>
  {domain.detail}
</small>

<small className="assessment-domain-weight">
  Weight {Math.round(domain.weight * 100)}%
  {Number.isFinite(domain.score)
    ? ` · Score ${domain.score.toFixed(2)} / 4`
    : ""}
</small>

      </div>


      <strong
        className={`risk-${domain.level}`}
      >
        {domain.riskLabel}
      </strong>

    </div>

  )
)}

</div>

{/* ==================================================
    OVERALL GIS ENVIRONMENTAL RISK
================================================== */}

{situationAssessment.overallRisk && (

  <div
    className={`overall-gis-risk risk-box-${situationAssessment.overallRisk.level}`}
  >

    <div className="overall-gis-risk-label">
      OVERALL GIS ENVIRONMENTAL RISK
    </div>


    <div className="overall-gis-risk-main">

      <strong
        className={`risk-${situationAssessment.overallRisk.level}`}
      >
        {situationAssessment.overallRisk.label}
      </strong>


      <span>

        {situationAssessment
          .overallRisk
          .percent != null
          ? `${situationAssessment.overallRisk.percent}%`
          : "—"}

      </span>

    </div>


    {Number.isFinite(
      situationAssessment
        .overallRisk
        .score
    ) && (

      <small>

        Weighted GIS risk score:{" "}

        {
          situationAssessment
            .overallRisk
            .score
            .toFixed(2)
        }

        {" / 4.00"}

      </small>

    )}


    {situationAssessment.assessmentCoverage && (

      <div className="assessment-coverage">

        <span>
          DATA COVERAGE
        </span>


        <strong>
          {
            situationAssessment
              .assessmentCoverage
              .percent
          }%
        </strong>


        <small>

          {
            situationAssessment
              .assessmentCoverage
              .availableDomains
          }

          {" / "}

          {
            situationAssessment
              .assessmentCoverage
              .totalDomains
          }

          {" domains · "}

          {
            situationAssessment
              .assessmentCoverage
              .confidence
          }

          {" confidence"}

        </small>

      </div>

    )}

  </div>

)}

{/* ==================================================
    ASSESSMENT BASIS
================================================== */}

<div className="assessment-basis">

  <div className="assessment-section-label">
    ASSESSMENT BASIS
  </div>


  <div className="assessment-basis-row">

    <span>
      LIVE CONDITIONS
    </span>

    <strong>
      Current
    </strong>

  </div>


  <div className="assessment-basis-row">

    <span>
      GIS ASSESSMENT YEAR
    </span>

    <strong>
      {situationAssessment.gisYear || year}
    </strong>

  </div>


  <div className="assessment-basis-row">

    <span>
      LAST ENVIRONMENT REFRESH
    </span>

    <strong>
      {formattedEnvironmentUpdate}
    </strong>

  </div>

</div>

{/* ==================================================
    HISTORICAL GIS RISK TREND
================================================== */}

<div className="assessment-trend-section">

  <div className="assessment-section-label">
    HISTORICAL GIS RISK TREND
  </div>


  {gisRiskTrendLoading && (

    <div className="assessment-trend-message">
      Calculating historical risk...
    </div>

  )}


  {gisRiskTrendError && (

    <div className="assessment-trend-message error">
      {gisRiskTrendError}
    </div>

  )}


  {!gisRiskTrendLoading &&
    gisRiskTrend.map(
      (item) => (

        <div
          className={
            item.year === year
              ? "assessment-trend-row active"
              : "assessment-trend-row"
          }
          key={item.year}
        >

          <span className="assessment-trend-year">
            {item.year}
          </span>


          <div className="assessment-trend-track">

            <div
              className={`assessment-trend-fill risk-${item.level}`}
              style={{
                width:
                  `${item.percent ?? 0}%`
              }}
            />

          </div>


          <strong
            className={`risk-${item.level}`}
          >
            {item.percent != null
              ? `${item.percent}%`
              : "—"}
          </strong>


          <small>
            {item.label}
          </small>

        </div>

      )
    )}

</div>

{gisTrendSummary && (

  <div className="assessment-trend-summary">

    <div className="assessment-section-label">
      TREND SUMMARY
    </div>

    {selectedYearComparison && (

  <div className="assessment-year-comparison">

    <div className="assessment-section-label">
      SELECTED YEAR VS BASELINE
    </div>


    <div className="assessment-year-comparison-grid">

      <div>

        <span>
          2000 BASELINE
        </span>

        <strong>
          {
            selectedYearComparison
              .baselinePercent
          }%
        </strong>

      </div>


      <div>

        <span>
          {selectedYearComparison.selectedYear}
        </span>

        <strong>
          {
            selectedYearComparison
              .selectedPercent
          }%
        </strong>

      </div>


      <div>

        <span>
          CHANGE
        </span>

        <strong>
          {
            selectedYearComparison
              .differencePercent > 0
              ? "+"
              : ""
          }

          {
            selectedYearComparison
              .differencePercent
          }%
        </strong>

      </div>

    </div>


    <div className="assessment-year-comparison-status">

      {
        selectedYearComparison
          .status
      }

    </div>

  </div>

)}


    <div className="assessment-trend-summary-grid">

      <div>
        <span>
          CHANGE
        </span>

        <strong>
          {gisTrendSummary.changePercent > 0
            ? "+"
            : ""}

          {gisTrendSummary.changePercent}%
        </strong>
      </div>


      <div>
        <span>
          DIRECTION
        </span>

        <strong>
          {gisTrendSummary.direction}
        </strong>
      </div>


      <div>
        <span>
          PEAK YEAR
        </span>

        <strong>
          {gisTrendSummary.peakYear}
        </strong>

        <small>
          {gisTrendSummary.peakPercent}% ·{" "}
          {gisTrendSummary.peakLabel}
        </small>
      </div>

    </div>

  </div>

)}

{/* ==================================================
    DOMAIN CHANGE DRIVERS
================================================== */}

{selectedYearDomainChanges.length > 0 && (

  <div className="assessment-domain-change">

    <div className="assessment-section-label">
      DOMAIN CHANGE DRIVERS
    </div>


    <div className="assessment-domain-change-subtitle">

      2000 → {year}

    </div>


    {selectedYearDomainChanges.map(
      (domain) => (

        <div
          className="assessment-domain-change-row"
          key={domain.key}
        >

          <span>
            {domain.label}
          </span>


          <strong
            className={
              domain.difference > 0.1
                ? "domain-change-increase"
                : domain.difference < -0.1
                  ? "domain-change-decrease"
                  : "domain-change-stable"
            }
          >

            {
              domain.differencePercent > 0
                ? "+"
                : ""
            }

            {
              domain.differencePercent
            }%

          </strong>


          <small>
            {domain.direction}
          </small>

        </div>

      )
    )}

  </div>

)}

{/* ==================================================
    HISTORICAL CHANGE INSIGHT
================================================== */}

{historicalChangeInsight && (

  <div
    className={`assessment-change-insight ${historicalChangeInsight.type}`}
  >

    <div className="assessment-section-label">
      HISTORICAL CHANGE INSIGHT
    </div>


    <strong>
      {historicalChangeInsight.title}
    </strong>


    <p>
      {historicalChangeInsight.message}
    </p>

  </div>

)}

{/* ==================================================
    HISTORICAL TREND INPUT BASIS
================================================== */}

<div className="assessment-trend-basis">

  <div className="assessment-section-label">
    HISTORICAL TREND INPUT BASIS
  </div>


  <div className="assessment-trend-basis-group">

    <span>
      YEAR-VARYING INPUTS
    </span>

    <strong>
      {
        historicalTrendBasis
          .dynamic
          .join(" · ")
      }
    </strong>

  </div>


  <div className="assessment-trend-basis-group">

    <span>
      CURRENTLY STATIC INPUTS
    </span>

    <strong>
      {
        historicalTrendBasis
          .static
          .join(" · ")
      }
    </strong>

  </div>


  <div className="assessment-trend-basis-note">

    Historical risk change is currently driven mainly by
    year-specific NDVI and Bare Soil Index values.
    Static spatial factors remain constant across the
    historical comparison.

  </div>

</div>

{/* ==================================================
    KEY RISK DRIVERS
================================================== */}

{situationAssessment.keyRiskDrivers?.length > 0 && (
<div className="assessment-driver-section">

  <div className="assessment-section-label">
    KEY RISK DRIVERS
  </div>


  {situationAssessment
    .keyRiskDrivers
    ?.map(
      (driver) => (

        <div
          className="assessment-driver-row"
          key={driver.label}
        >

          <div className="assessment-driver-rank">
            {driver.rank}
          </div>


          <div className="assessment-driver-info">

            <span>
              {driver.label}
            </span>

            <small>
              {driver.value}
            </small>

          </div>


          <strong
            className={`risk-${driver.risk.level}`}
          >
            {driver.risk.label}
          </strong>

        </div>

      )
    )}

</div>
)}

{/* ==================================================
    ACTION GUIDANCE
================================================== */}

<div className="assessment-action-section">

  <div className="assessment-section-label">
    ACTION GUIDANCE
  </div>


  {situationAssessment.actionGuidance?.map(
    (item, index) => (

      <div
        className="assessment-action-row"
        key={`${item.domain}-${index}`}
      >

        <div className="assessment-action-top">

          <span>
            {item.domain}
          </span>

          <strong
            className={
              item.priority === "Critical"
                ? "action-critical"
                : item.priority === "High"
                  ? "action-high"
                  : "action-routine"
            }
          >
            {item.priority}
          </strong>

        </div>


        <p>
          {item.action}
        </p>


        <small>
          {item.detail}
        </small>

      </div>

    )
  )}

</div>

        <div className="assessment-reason-section">

          <span className="assessment-section-label">
            WHY THIS STATUS
          </span>


          {situationAssessment.reasons.map(
            (reason, index) => (

              <div
                className="assessment-reason"
                key={index}
              >

                <span>
                  {index + 1}
                </span>

                <p>
                  {reason}
                </p>

              </div>

            )
          )}

        </div>


        <div className="assessment-context">

          <span>
            ASSESSMENT LOCATION
          </span>

          <strong>

            {environmentContext
              ?.administrative?.taluk || "—"}

            {" · "}

            {environmentContext
              ?.administrative?.district || "—"}

          </strong>

        </div>


        <div className="assessment-method-note">

          Decision-support heuristic based on
          current API-derived environmental conditions
          and spatial proximity. This is not a statutory
          environmental compliance assessment.

        </div>

      </div>

    )}

  </div>

)}

          <Panel title="Legend">
  

  {layers.drainage && (
  <div className="legend-group">

    <div className="legend-title">
      Drainage Network
    </div>

    <Legend
      color="#2196f3"
      label="Drainage / River Network"
    />

    <div className="legend-unavailable">
      Line width varies by river order
    </div>

  </div>
)}

{layers.watershed && (
  <div className="legend-group">

    <div className="legend-title">
      Watershed
    </div>

    <Legend
      color="#f31313"
      label="Watershed Area"
    />

    <div className="legend-unavailable">
      Boundary: watershed / sub-basin extent
    </div>

  </div>
)}

{layers.expiredMiningLease && (
  <div className="legend-group">

    <div className="legend-title">
      Expired Mining Lease
    </div>

    <Legend
      color="#ff8c42"
      label="Expired Lease Area"
    />

    <div className="legend-unavailable">
      Dashed outline represents expired lease boundary
    </div>

  </div>
)}

{layers.presentMiningLease && (
  <div className="legend-group">

    <div className="legend-title">
      Present Mining Lease
    </div>

    <Legend
      color="#00c853"
      label="Active / Present Lease Area"
    />

    <div className="legend-unavailable">
      Solid boundary represents present mining lease
    </div>

  </div>
)}

  {/* MINING LEGEND */}
  {layers.mining && (
    <div className="legend-group">

      <div className="legend-title">
        Mining
      </div>

      <Legend
        color="#d14b9b"
        label={`Mining extent — ${year}`}
      />

    </div>
  )}


  {/* LULC LEGEND */}
  {layers.lulc && (
    <div className="legend-group">

      <div className="legend-title">
        LULC — {year}
      </div>

      {lulcLegend.length > 0 ? (
        lulcLegend.map((item) => (
          <Legend
            key={`${year}-${item.value}`}
            color={item.color}
            label={item.name}
          />
        ))
      ) : (
        <div className="legend-unavailable">
          LULC data unavailable for {year}
        </div>
      )}

    </div>
  )}

  {/* NDVI LEGEND */}
  {layers.ndvi && (
    <div className="legend-group">

      <div className="legend-title">
        NDVI — {year}
      </div>

      {ndviLegend.map((item) => (
        <Legend
          key={`ndvi-${item.value}`}
          color={item.color}
          label={item.name}
        />
      ))}

    </div>
  )}

  {/* LST LEGEND */}
  {layers.lst && (
    <div className="legend-group">

      <div className="legend-title">
        LST — {year} (°C)
      </div>

      <div className="lst-gradient"></div>

      {/* Evenly spaced ticks across the 14–85 °C stretch used by the tiles */}
      <div className="lst-scale">
        <span>14</span>
        <span>32</span>
        <span>50</span>
        <span>67</span>
        <span>85</span>
      </div>

      <div className="legend-unavailable">
        Land surface temperature, °C
      </div>

    </div>
  )}

  {/* BARE SOIL INDEX LEGEND */}
  {layers.bsi && (
    <div className="legend-group">

      <div className="legend-title">
        Bare Soil Index — {year}
      </div>

      <Legend
        color="#FFF3D6"
        label="Very Low Bare Soil"
      />

      <Legend
        color="#E8C98A"
        label="Low Bare Soil"
      />

      <Legend
        color="#C99752"
        label="Moderate Bare Soil"
      />

      <Legend
        color="#9A6233"
        label="High Bare Soil"
      />

      <Legend
        color="#5D321B"
        label="Very High Bare Soil"
      />

    </div>
  )}

  {/* =====================================================
    DRAINAGE DENSITY LEGEND
===================================================== */}

{layers.drainageDensity && (
  <div className="legend-group">

    <div className="legend-title">
      Drainage Density
    </div>

    <Legend
      color="#d7efff"
      label="Class 1"
    />

    <Legend
      color="#a9d6f5"
      label="Class 2"
    />

    <Legend
      color="#73b3d8"
      label="Class 3"
    />

    <Legend
      color="#3f8fc5"
      label="Class 4"
    />

    <Legend
      color="#145b8a"
      label="Class 5"
    />

  </div>
)}


{/* =====================================================
    TURBIDITY LEGEND
    Available only for 2025
===================================================== */}

{layers.turbidity && Number(year) === 2025 && (
  <div className="legend-group">

    <div className="legend-title">
      Turbidity Index — 2025
    </div>

    <Legend
      color="#fff7bc"
      label="Very Low Turbidity"
    />

    <Legend
      color="#fee391"
      label="Low Turbidity"
    />

    <Legend
      color="#fec44f"
      label="Moderate Turbidity"
    />

    <Legend
      color="#fe9929"
      label="High Turbidity"
    />

    <Legend
      color="#d95f0e"
      label="Very High Turbidity"
    />

  </div>
)}

{layers.turbidity && Number(year) !== 2025 && (
  <div className="legend-group">

    <div className="legend-title">
      Turbidity Index
    </div>

    <div className="legend-unavailable">
      Data available only for 2025
    </div>

  </div>
)}


{/* =====================================================
    WATERBODY SHRINKAGE LEGEND
    Available only for 2025
===================================================== */}

{layers.waterShrinkage && Number(year) === 2025 && (
  <div className="legend-group">

    <div className="legend-title">
      Waterbody Shrinkage — 2025
    </div>

    <Legend
      color="#9ec9e100"
      label="No Detected Shrinkage"
    />

    <Legend
      color="#08519c"
      label="Water Body Shrinkage"
    />

  </div>
)}

{layers.waterShrinkage && Number(year) !== 2025 && (
  <div className="legend-group">

    <div className="legend-title">
      Waterbody Shrinkage
    </div>

    <div className="legend-unavailable">
      Data available only for 2025
    </div>

  </div>
)}

{/* =====================================================
    SOIL TYPE LEGEND
===================================================== */}

{layers.soilType && (
  <div className="legend-group">

    <div className="legend-title">
      Soil Type
    </div>

    <Legend color="#2b83ba00" label="Water Body" />
    <Legend color="#e6c98b" label="Arenosols" />
    <Legend color="#c9b27c" label="Calcisols" />
    <Legend color="#a67c52" label="Cambisols" />
    <Legend color="#7fcdbb" label="Fluvisols" />
    <Legend color="#74a9cf" label="Gleysols" />
    <Legend color="#b07d62" label="Leptosols" />
    <Legend color="#d95f0e" label="Lixisols" />
    <Legend color="#8c510a" label="Luvisols" />
    <Legend color="#dfc27d" label="Regosols" />
    <Legend color="#5b4636" label="Vertisols" />

  </div>
)}

{/* =====================================================
    SOIL EROSION LEGEND
===================================================== */}

{layers.soilErosion && (
  <div className="legend-group">

    <div className="legend-title">
      Soil Erosion
    </div>

    <Legend
      color="#ffffcc"
      label="Very Low"
    />

    <Legend
      color="#fed976"
      label="Low"
    />

    <Legend
      color="#feb24c"
      label="Moderate"
    />

    <Legend
      color="#fd8d3c"
      label="High"
    />

    <Legend
      color="#e31a1c"
      label="Very High"
    />

  </div>
)}

{layers.airPollution && (
  <div className="legend-group">

    <div className="legend-title">
      Air Pollution
    </div>

    <Legend color="#ffffb2" label="Class 1" />
    <Legend color="#fecc5c" label="Class 2" />
    <Legend color="#fd8d3c" label="Class 3" />
    <Legend color="#f03b20" label="Class 4" />
    <Legend color="#bd0026" label="Class 5" />

  </div>
)}

{layers.apsi && (
  <div className="legend-group">

    <div className="legend-title">
      APSI
    </div>

    <Legend
      color="#ffffcc"
      label="Very Low Susceptible"
    />

    <Legend
      color="#fed976"
      label="Low Susceptible"
    />

    <Legend
      color="#fd8d3c"
      label="Moderate Susceptible"
    />

    <Legend
      color="#e31a1c"
      label="High Susceptible"
    />

    <Legend
      color="#800026"
      label="Very High Susceptible"
    />

  </div>
)}

{layers.elevation && (
  <div className="legend-group">

    <div className="legend-title">
      Elevation
    </div>

    <div className="elevation-gradient"></div>

    <div className="elevation-scale">
      <span>315 m</span>
      <span>550 m</span>
      <span>765 m</span>
      <span>1109 m</span>
    </div>

  </div>
)}

{layers.roadNetwork && (
  <div className="legend-group">

    <div className="legend-title">
      Road Network
    </div>

    <Legend
      color="#d95f02"
      label="Trunk"
    />

    <Legend
      color="#f28e2b"
      label="Primary"
    />

    <Legend
      color="#f6b94a"
      label="Secondary"
    />

    <Legend
      color="#f7d794"
      label="Tertiary"
    />

  </div>
)}

{layers.railwayNetwork && (
  <div className="legend-group">

    <div className="legend-title">
      Railway Network
    </div>

    <Legend
      color="#292929"
      label="Railway"
    />

  </div>
)}


  {/* VEGETATION LOSS LEGEND */}
  {layers.vegetationLoss && (
    <div className="legend-group">

      <div className="legend-title">
        Vegetation Loss
      </div>

      <Legend
        color="#d73027"
        label="Severe vegetation loss"
      />

      <Legend
        color="#fc8d59"
        label="Moderate vegetation loss"
      />

      <Legend
        color="#4575b4"
        label="Stable"
      />

      <Legend
        color="#91cf60"
        label="Moderate vegetation gain"
      />

      <Legend
        color="#1a9850"
        label="High vegetation gain"
      />

    </div>
  )}

  {/* =====================================================
    GEOLOGY LEGEND
===================================================== */}

{layers.geology && (
  <div className="legend-group">

    <div className="legend-title">
      Geology
    </div>

    <Legend color="#a6611a" label="Archaean" />
    <Legend color="#dfc27d" label="Archaean - Proterozoic" />
    <Legend color="#d8b365" label="Archaean- Proterozoic" />
    <Legend color="#bf812d" label="Archaean- Palaeoproterozoic" />
    <Legend color="#80cdc1" label="Palaeoproterozoic" />
    <Legend color="#35978f" label="Proterozoic" />
    <Legend color="#01665e" label="Mesoproterozoic" />
    <Legend color="#5aae61" label="Neoproterozoic" />
    <Legend color="#a6dba0" label="Neoproterozoic - Cambrian" />
    <Legend color="#f46d43" label="Late Cretaceous - Palaeocene" />
    <Legend color="#fdae61" label="Cenozoic" />
    <Legend color="#fee08b" label="Miocene - Pliocene" />
    <Legend color="#ffffbf" label="Quaternary" />

  </div>
)}

{/* =====================================================
    GEOMORPHOLOGY LEGEND
===================================================== */}

{layers.geomorphology && (
  <div className="legend-group">

    <div className="legend-title">
      Geomorphology
    </div>

    <Legend color="#4ea3d8" label="Waterbodies - Other" />
    <Legend color="#2171b5" label="Waterbody - River" />
    <Legend color="#c2a56b" label="Low Dissected Hills and Valleys" />
    <Legend color="#a77c43" label="Moderately Dissected Hills and Valleys" />
    <Legend color="#7b542d" label="Highly Dissected Hills and Valleys" />
    <Legend color="#e5d8a8" label="Pediment Pediplain Complex" />
    <Legend color="#d9a96c" label="Low Dissected Plateau" />
    <Legend color="#bd7e45" label="Moderately Dissected Plateau" />
    <Legend color="#8c542d" label="Highly Dissected Plateau" />
    <Legend color="#b8e186" label="Flood Plain" />
    <Legend color="#d9f0a3" label="Alluvial Plain" />
    <Legend color="#8c6d5a" label="Quarry and Mine Dump" />
    <Legend color="#2b8cbe" label="Dam and Reservoir" />
    <Legend color="#f6e8c3" label="Coastal Plain" />
    <Legend color="#fdd49e" label="Aeolian Sand Dune" />
    <Legend color="#fee8c8" label="Aeolian Sand Sheet" />
    <Legend color="#fdbb84" label="Aeolian dune complex" />
    <Legend color="#969696" label="Anthropogenic terrain" />
    <Legend color="#c994c7" label="Piedmont Slope" />
    <Legend color="#dfc27d" label="Bajada" />
    <Legend color="#f7f7f7" label="Salt Pan" />
    <Legend color="#80cdc1" label="Offshore Island" />
    <Legend color="#35978f" label="Sea Stacks" />

  </div>
)}

{/* =====================================================
    LINEAMENT LEGEND
===================================================== */}

{layers.lineament && (
  <div className="legend-group">

    <div className="legend-title">
      Lineament
    </div>

    <Legend color="#ff0000" label="Fault" />
    <Legend color="#9c27b0" label="Shear Zone" />
    <Legend color="#ff9800" label="Dyke" />
    <Legend color="#e91e63" label="Joint / Fracture" />
    <Legend color="#673ab7" label="Axial Trace of Fold" />
    <Legend color="#2196f3" label="Drainage Parallel" />
    <Legend color="#795548" label="Ridge Parallel" />
    <Legend color="#4caf50" label="Scarp Parallel" />
    <Legend color="#00bcd4" label="Parallel to Shoreline" />
    <Legend color="#607d8b" label="Break-in Slope" />

  </div>
)}

</Panel>

          <Panel title="Inspector">

  {!selectedFeature ||
  !selectedFeatureMeta ? (

    <div className="inspector">

      <strong>
        No feature selected
      </strong>

      <p>
        Click a mining area, road, boundary,
        drainage feature or another vector layer
        to inspect its attributes.
      </p>

    </div>

  ) : (

    <div className="inspector active">

      <div className="inspector-category">
        {selectedFeatureMeta.category}
      </div>

      <strong className="inspector-title">
        {selectedFeatureMeta.title}
      </strong>

      {selectedFeatureMeta.subtitle && (

        <div className="inspector-subtitle">
          {selectedFeatureMeta.subtitle}
        </div>

      )}


      <div className="inspector-attributes">

        {getFeatureFields(
          selectedFeature
        ).map(
          ([label, value]) => (

            <div
              className="inspector-attribute-row"
              key={label}
            >

              <span>
                {label}
              </span>

              <strong>
                {value}
              </strong>

            </div>

          )
        )}

      </div>


      {selectedFeature.coordinates && (

        <div className="inspector-location">

          <span>
            LOCATION
          </span>

          <strong>
            {selectedFeature.coordinates.lat.toFixed(6)}
            {", "}
            {selectedFeature.coordinates.lng.toFixed(6)}
          </strong>

        </div>

      )}


      <button
        type="button"
        className="inspector-clear-button"
        onClick={() =>
          setSelectedFeature(null)
        }
      >
        Clear Selection
      </button>

    </div>

  )}

</Panel>

<Panel title="Mining Lease Summary">

  {miningLeaseSummaryLoading && (
    <div className="lease-summary-message">
      Loading lease statistics...
    </div>
  )}

  {miningLeaseSummaryError && (
    <div className="lease-summary-message error">
      {miningLeaseSummaryError}
    </div>
  )}

  {miningLeaseSummary?.status === "ok" && (
    <div className="lease-summary">

      <div className="lease-summary-grid">

        <div className="lease-summary-card present">
          <span>Present Leases</span>

          <strong>
            {
              miningLeaseSummary
                .present
                .lease_count
            }
          </strong>

          <small>
            Area:{" "}
            {
              Number(
                miningLeaseSummary
                  .present
                  .total_lease_area
              ).toLocaleString(
                "en-IN",
                {
                  maximumFractionDigits: 2
                }
              )
            }
          </small>
        </div>

        <div className="lease-summary-card expired">
          <span>Expired Leases</span>

          <strong>
            {
              miningLeaseSummary
                .expired
                .lease_count
            }
          </strong>

          <small>
            Area:{" "}
            {
              Number(
                miningLeaseSummary
                  .expired
                  .total_lease_area
              ).toLocaleString(
                "en-IN",
                {
                  maximumFractionDigits: 2
                }
              )
            }
          </small>
        </div>

      </div>

      <div className="lease-comparison">

  <div className="lease-comparison-title">
    Lease Comparison
  </div>

  <div className="lease-comparison-row">

    <span>
      Lease Count Difference
    </span>

    <strong>
      {
        miningLeaseSummary.present.lease_count -
        miningLeaseSummary.expired.lease_count
      }
    </strong>

  </div>

  <div className="lease-comparison-row">

    <span>
      Area Difference
    </span>

    <strong>
      {
        (
          miningLeaseSummary.present.total_lease_area -
          miningLeaseSummary.expired.total_lease_area
        ).toLocaleString(
          "en-IN",
          {
            maximumFractionDigits: 2
          }
        )
      }
    </strong>

  </div>

  <div className="lease-comparison-status">

    {
      miningLeaseSummary.present.lease_count >
      miningLeaseSummary.expired.lease_count
        ? "Present leases exceed expired leases"
        : miningLeaseSummary.present.lease_count <
          miningLeaseSummary.expired.lease_count
          ? "Expired leases exceed present leases"
          : "Present and expired lease counts are equal"
    }

  </div>

</div>


      <div className="lease-summary-section-title">
        Present Lease Minerals
      </div>


      <div className="lease-mineral-list">

        {
          miningLeaseSummary
            .top_minerals
            ?.map(
              (item) => (

                <div
                  className="lease-mineral-row"
                  key={item.mineral}
                >

                  <span>
                    {item.mineral}
                  </span>

                  <strong>
                    {item.lease_count}
                  </strong>

                </div>

              )
            )
        }

      </div>


      <div className="lease-summary-note">
        Area values are shown using the source
        database field until the lease-area unit
        is formally validated.
      </div>

    </div>
  )}

</Panel>

          <Panel title="Environment Summary">

            <div className="metric">
              <span>Year</span>
              <strong>{year}</strong>
            </div>

            <div className="metric">
              <span>View</span>
              <strong>{mode === "3d" ? "3D" : "2D"}</strong>
            </div>

          </Panel>

        </aside>

      </main>

      <footer className="timeline">

        <div className="timeline-title">
          Historical Environment
        </div>

        <input
          type="range"
          min="0"
          max="5"
          step="1"
          value={years.indexOf(year)}
          onChange={(e) =>
            setYear(years[Number(e.target.value)])
          }
        />

        <div className="timeline-years">

          {years.map((item) => (
            <button
              key={item}
              className={year === item ? "year-active" : ""}
              onClick={() => setYear(item)}
            >
              {item}
            </button>
          ))}

        </div>

      </footer>

      {situationAssessment && (

  <div className="assessment-print-only">

    <div className="print-report-header">

      <h1>
        Ballari–Vijayanagara
      </h1>

      <h2>
        Mine–Environment Digital Twin
      </h2>

      <p>
        Environmental Assessment Report
      </p>

    </div>


    <div className="print-report-meta">

      <div>
        <span>ASSESSMENT LOCATION</span>
        <strong>
          {environmentPoint.latitude.toFixed(6)},
          {" "}
          {environmentPoint.longitude.toFixed(6)}
        </strong>
      </div>


      <div>
        <span>TALUK</span>
        <strong>
          {environmentContext
            ?.administrative
            ?.taluk || "—"}
        </strong>
      </div>


      <div>
        <span>DISTRICT</span>
        <strong>
          {environmentContext
            ?.administrative
            ?.district || "—"}
        </strong>
      </div>


      <div>
        <span>GIS ASSESSMENT YEAR</span>
        <strong>
          {year}
        </strong>
      </div>

    </div>

    <div>
  <span>REPORT ID</span>

  <strong>
    BV-MEDT-{year}-
    {environmentPoint.latitude
      .toFixed(3)
      .replace(".", "")}
    -
    {environmentPoint.longitude
      .toFixed(3)
      .replace(".", "")}
  </strong>
</div>


<div>
  <span>REPORT GENERATED</span>

  <strong>
    {new Date().toLocaleString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      }
    )}
  </strong>
</div>


    <div className="print-report-section">

      <h3>
  Current Situation Assessment
</h3>

<p className="print-section-subtitle">
  Current API-derived environmental and proximity conditions
</p>

      <div className="print-report-highlight">

        <div>
          <span>API-DERIVED STATUS</span>

          <strong>
            {situationAssessment.status}
          </strong>
        </div>


        <div>
          <span>CURRENT CONDITION SCORE</span>

          <strong>
            {situationAssessment.score}
          </strong>
        </div>

      </div>

    </div>

    {/* ==================================================
    CURRENT ENVIRONMENTAL CONDITIONS
================================================== */}

<div className="print-report-section">

  <h3>
    Current Environmental Conditions
  </h3>


  <div className="print-report-data-grid">

    {situationAssessment.indicators?.map(
      (indicator) => (

        <div
          className="print-report-data-item"
          key={indicator.label}
        >

          <span>
            {indicator.label}
          </span>

          <strong>
            {indicator.value}
          </strong>

        </div>

      )
    )}

  </div>

</div>

{/* ==================================================
    GIS CONDITIONS
================================================== */}

<div className="print-report-section">

  <h3>
    GIS Conditions — {year}
  </h3>


  <div className="print-report-data-grid">

    {situationAssessment.gisIndicators?.map(
      (indicator) => (

        <div
          className="print-report-data-item"
          key={indicator.label}
        >

          <span>
            {indicator.label}
          </span>

          <strong>
            {indicator.value}
          </strong>

          {indicator.detail && (
            <small className="print-report-data-detail">
              {indicator.detail}
            </small>
          )}

        </div>

      )
    )}

  </div>

  {/* ==================================================
    ENVIRONMENTAL RISK DOMAINS
================================================== */}

<div className="print-report-section">

  <h3>
    Environmental Risk Domains
  </h3>

  {/* ==================================================
    ENVIRONMENTAL RISK DOMAIN GRAPH
================================================== */}

{situationAssessment.domainRisks?.length > 0 && (

  <div className="print-domain-chart">

    <div className="print-chart-title">
      Risk Score by Environmental Domain
    </div>

    <div className="print-chart-scale">

      <span>0</span>
      <span>1</span>
      <span>2</span>
      <span>3</span>
      <span>4</span>

    </div>


    {situationAssessment.domainRisks.map(
      (domain) => {

        const score =
          domain.score ?? NaN;

        const percentage =
          Number.isFinite(score)
            ? Math.max(
                0,
                Math.min(
                  100,
                  (score / 4) * 100
                )
              )
            : 0;


        return (

          <div
            className="print-domain-chart-row"
            key={`graph-${domain.label}`}
          >

            <div className="print-domain-chart-label">

              <strong>
                {domain.label}
              </strong>

              <span>
                {domain.riskLabel}
              </span>

            </div>


            <div className="print-domain-chart-track">

              <div
                className={
                  `print-domain-chart-fill risk-${domain.level}`
                }
                style={{
                  width:
                    `${percentage}%`
                }}
              />

            </div>


            <strong className="print-domain-chart-value">

              {Number.isFinite(score)
                ? score.toFixed(2)
                : "—"}

            </strong>

          </div>

        );

      }
    )}

    <div className="print-chart-caption">
      Risk score scale: 0 = Very Low · 4 = Very High
    </div>

  </div>

)}


  <div className="print-risk-table">

    <div className="print-risk-table-header">
      <span>DOMAIN</span>
      <span>DETAIL</span>
      <span>WEIGHT</span>
      <span>SCORE</span>
      <span>RISK</span>
    </div>


    {situationAssessment.domainRisks?.map(
      (domain) => (

        <div
          className="print-risk-table-row"
          key={domain.label}
        >

          <strong>
            {domain.label}
          </strong>

          <span>
            {domain.detail}
          </span>

          <span>
            {Math.round(domain.weight * 100)}%
          </span>

          <span>
            {Number.isFinite(domain.score)
              ? domain.score.toFixed(2)
              : "—"}
          </span>

          <strong>
            {domain.riskLabel}
          </strong>

        </div>

      )
    )}

  </div>

</div>


<div className="print-report-section">

  <h3>
  Spatial GIS Environmental Risk
</h3>

<p className="print-section-subtitle">
  Risk derived from mapped environmental indicators
  and spatial proximity
</p>

      <div className="print-report-highlight">

        <div>
          <span>OVERALL GIS RISK</span>

          <strong>
            {situationAssessment
              .overallRisk
              ?.label || "—"}
          </strong>
        </div>


        <div>
          <span>RISK PERCENTAGE</span>

          <strong>
            {situationAssessment
              .overallRisk
              ?.percent != null
              ? `${situationAssessment.overallRisk.percent}%`
              : "—"}
          </strong>
        </div>

      </div>

      </div>

      {/* ==================================================
    HISTORICAL GIS RISK TREND
================================================== */}

<div className="print-report-section">

  <h3>
    Historical GIS Risk Trend
  </h3>

  {/* ==================================================
    HISTORICAL GIS RISK LINE GRAPH
================================================== */}

{!gisRiskTrendLoading &&
  Array.isArray(gisRiskTrend) &&
  gisRiskTrend.filter(
    (item) =>
      Number.isFinite(item.percent)
  ).length >= 2 && (

    (() => {

      const validTrend =
        gisRiskTrend.filter(
          (item) =>
            Number.isFinite(item.percent)
        );


      const chartWidth = 560;
      const chartHeight = 180;

      const paddingLeft = 38;
      const paddingRight = 18;
      const paddingTop = 18;
      const paddingBottom = 30;


      const plotWidth =
        chartWidth -
        paddingLeft -
        paddingRight;

      const plotHeight =
        chartHeight -
        paddingTop -
        paddingBottom;


      const points =
        validTrend.map(
          (item, index) => {

            const percent =
              Math.max(
                0,
                Math.min(
                  100,
                  Number(item.percent)
                )
              );


            const x =
              paddingLeft +
              (
                validTrend.length > 1
                  ? (
                      index /
                      (
                        validTrend.length -
                        1
                      )
                    ) *
                    plotWidth
                  : 0
              );


            const y =
              paddingTop +
              plotHeight -
              (
                percent /
                100
              ) *
              plotHeight;


            return {
              ...item,
              percent,
              x,
              y
            };

          }
        );


      const polylinePoints =
        points
          .map(
            (point) =>
              `${point.x},${point.y}`
          )
          .join(" ");


      return (

        <div className="print-history-chart">

          <div className="print-chart-title">
            GIS Environmental Risk Trend · 2000–2025
          </div>


          <svg
            className="print-history-svg"
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            role="img"
            aria-label="Historical GIS environmental risk trend"
          >

            {/* GRID LINES */}

            {[0, 25, 50, 75, 100].map(
              (tick) => {

                const y =
                  paddingTop +
                  plotHeight -
                  (
                    tick /
                    100
                  ) *
                  plotHeight;


                return (

                  <g key={tick}>

                    <line
                      x1={paddingLeft}
                      y1={y}
                      x2={
                        chartWidth -
                        paddingRight
                      }
                      y2={y}
                      className="print-history-grid-line"
                    />

                    <text
                      x={
                        paddingLeft -
                        8
                      }
                      y={
                        y + 3
                      }
                      textAnchor="end"
                      className="print-history-axis-text"
                    >
                      {tick}%
                    </text>

                  </g>

                );

              }
            )}


            {/* TREND LINE */}

            <polyline
              points={polylinePoints}
              className="print-history-line"
            />


            {/* YEAR POINTS */}

            {points.map(
              (point) => (

                <g
                  key={
                    `trend-${point.year}`
                  }
                >

                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={
                      Number(point.year) ===
                      Number(year)
                        ? 5
                        : 4
                    }
                    className={
                      Number(point.year) ===
                      Number(year)
                        ? "print-history-point selected"
                        : "print-history-point"
                    }
                  />


                  <text
                    x={point.x}
                    y={
                      chartHeight -
                      10
                    }
                    textAnchor="middle"
                    className="print-history-year"
                  >
                    {point.year}
                  </text>


                  <text
                    x={point.x}
                    y={
                      point.y -
                      9
                    }
                    textAnchor="middle"
                    className="print-history-value"
                  >
                    {point.percent}%
                  </text>

                </g>

              )
            )}

          </svg>


          <div className="print-chart-caption">
            Historical GIS environmental risk derived from
            available year-specific and static spatial indicators.
          </div>

        </div>

      );

    })()

)}


  {gisRiskTrendLoading && (
    <p>
      Calculating historical risk...
    </p>
  )}

</div>

{/* ==================================================
    TREND SUMMARY + BASELINE COMPARISON
================================================== */}

{gisTrendSummary && (

  <div className="print-report-section">

    <h3>
      Historical Trend Summary
    </h3>


    <div className="print-trend-summary-grid">

      <div>
        <span>CHANGE</span>

        <strong>
          {gisTrendSummary.changePercent > 0
            ? "+"
            : ""}

          {gisTrendSummary.changePercent}%
        </strong>
      </div>


      <div>
        <span>DIRECTION</span>

        <strong>
          {gisTrendSummary.direction}
        </strong>
      </div>


      <div>
        <span>PEAK YEAR</span>

        <strong>
          {gisTrendSummary.peakYear}
        </strong>

        <small>
          {gisTrendSummary.peakPercent}% ·{" "}
          {gisTrendSummary.peakLabel}
        </small>
      </div>

    </div>


    {selectedYearComparison && (

      <div className="print-baseline-comparison">

        <h4>
          Selected Year vs 2000 Baseline
        </h4>


        <div className="print-baseline-grid">

          <div>
            <span>2000 BASELINE</span>

            <strong>
              {selectedYearComparison.baselinePercent}%
            </strong>
          </div>


          <div>
            <span>
              {selectedYearComparison.selectedYear}
            </span>

            <strong>
              {selectedYearComparison.selectedPercent}%
            </strong>
          </div>


          <div>
            <span>CHANGE</span>

            <strong>
              {selectedYearComparison.differencePercent > 0
                ? "+"
                : ""}

              {selectedYearComparison.differencePercent}%
            </strong>
          </div>

        </div>


        <p className="print-baseline-status">
          {selectedYearComparison.status}
        </p>

      </div>

    )}

  </div>

)}

{/* ==================================================
    DOMAIN CHANGE DRIVERS
================================================== */}

{selectedYearDomainChanges?.length > 0 && (

  <div className="print-report-section">

    <h3>
      Domain Change Drivers
    </h3>

    <p className="print-section-subtitle">
      2000 → {year}
    </p>


    <div className="print-domain-change-table">

      <div className="print-domain-change-header">
        <span>DOMAIN</span>
        <span>CHANGE</span>
        <span>DIRECTION</span>
      </div>


      {selectedYearDomainChanges.map(
        (domain) => (

          <div
            className="print-domain-change-row"
            key={domain.key}
          >

            <strong>
              {domain.label}
            </strong>


            <span>
              {domain.differencePercent > 0
                ? "+"
                : ""}

              {domain.differencePercent}%
            </span>


            <span>
              {domain.direction}
            </span>

          </div>

        )
      )}

    </div>

  </div>

)}

{/* ==================================================
    HISTORICAL CHANGE INSIGHT
================================================== */}

{historicalChangeInsight && (

  <div className="print-report-section">

    <h3>
      Historical Change Insight
    </h3>


    <div className="print-change-insight">

      <strong>
        {historicalChangeInsight.title}
      </strong>

      <p>
        {historicalChangeInsight.message}
      </p>

    </div>

  </div>

)}

{/* ==================================================
    KEY RISK DRIVERS
================================================== */}

{situationAssessment.keyRiskDrivers?.length > 0 && (

  <div className="print-report-section">

    <h3>
      Key Risk Drivers
    </h3>


    <div className="print-driver-table">

      <div className="print-driver-header">
        <span>RANK</span>
        <span>DRIVER</span>
        <span>VALUE</span>
        <span>RISK</span>
      </div>


      {situationAssessment.keyRiskDrivers.map(
        (driver) => (

          <div
            className="print-driver-row"
            key={driver.label}
          >

            <strong>
              {driver.rank}
            </strong>


            <span>
              {driver.label}
            </span>


            <span>
              {driver.value}
            </span>


            <strong>
              {driver.risk.label}
            </strong>

          </div>

        )
      )}

    </div>

  </div>

)}

{/* ==================================================
    ACTION GUIDANCE
================================================== */}

{situationAssessment.actionGuidance?.length > 0 && (

  <div className="print-report-section">

    <h3>
      Action Guidance
    </h3>


    <div className="print-action-list">

      {situationAssessment.actionGuidance.map(
        (item, index) => (

          <div
            className="print-action-item"
            key={`${item.domain}-${index}`}
          >

            <div className="print-action-top">

              <strong>
                {item.domain}
              </strong>


              <span>
                {item.priority}
              </span>

            </div>


            <p>
              {item.action}
            </p>


            <small>
              {item.detail}
            </small>

          </div>

        )
      )}

    </div>

  </div>

)}

{/* ==================================================
    WHY THIS STATUS
================================================== */}

{situationAssessment.reasons?.length > 0 && (

  <div className="print-report-section">

    <h3>
  Why the Current Situation Status
</h3>

<p className="print-section-subtitle">
  Based on current API-derived environmental conditions
  and platform attention rules
</p>


    <div className="print-reason-list">

      {situationAssessment.reasons.map(
        (reason, index) => (

          <div
            className="print-reason-item"
            key={index}
          >

            <span>
              {index + 1}
            </span>


            <p>
              {reason}
            </p>

          </div>

        )
      )}

    </div>

  </div>

)}

{/* ==================================================
    ASSESSMENT METHOD
================================================== */}

<div className="print-report-section">

  <h3>
    Assessment Method
  </h3>


  <div className="print-method-box">

    <p>
      This assessment combines current API-derived
      environmental conditions with GIS-based
      environmental indicators, historical raster
      analysis and spatial proximity information.
    </p>


    <p>
      The GIS environmental risk assessment considers
      Air, Vegetation, Soil / Land, Water and Mining
      pressure domains.
    </p>


    <p>
      Historical environmental change is currently
      evaluated primarily using year-specific NDVI
      and Bare Soil Index values. Other mapped spatial
      factors remain static unless year-specific data
      are available.
    </p>

  </div>

</div>

<div className="print-report-disclaimer">

  <strong>
    Assessment Disclaimer
  </strong>

  <p>
    Decision-support heuristic based on current
    API-derived environmental conditions and spatial
    proximity. This is not a statutory environmental
    compliance assessment.
  </p>

</div>

    </div>


    {situationAssessment.assessmentCoverage && (

      <div className="print-report-section">

        <h3>
          Assessment Data Coverage
        </h3>

        <p>
          {
            situationAssessment
              .assessmentCoverage
              .availableDomains
          }
          {" / "}
          {
            situationAssessment
              .assessmentCoverage
              .totalDomains
          }
          {" domains available · "}
          {
            situationAssessment
              .assessmentCoverage
              .percent
          }
          {"% coverage · "}
          {
            situationAssessment
              .assessmentCoverage
              .confidence
          }
          {" confidence"}
        </p>

      </div>

    )}


    <div className="print-report-section">

      <h3>
        Assessment Basis
      </h3>

      <p>
        Live environmental conditions: Current
      </p>

      <p>
        GIS assessment year: {year}
      </p>

      <p>
        Last environment refresh:{" "}
        {formattedEnvironmentUpdate}
      </p>

    </div>


    <div className="print-report-footer">

      Decision-support assessment generated from the
      Ballari–Vijayanagara Mine–Environment Digital Twin.
      This is not a statutory environmental compliance
      assessment.

    </div>

    <div className="print-final-footer">

  <div>
    Ballari–Vijayanagara Mine–Environment Digital Twin
  </div>

  <div>
    Avakaza Geoscience Research Technologies
  </div>

</div>

  </div>

)}


    </div>
  );
}

function Panel({ title, children }) {
  return (
    <div className="panel-section">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

function Layer({
  label,
  color,
  checked = false,
  onChange
}) {
  const inputProps = onChange
    ? {
        checked,
        onChange: (event) =>
          onChange(event.target.checked)
      }
    : {
        defaultChecked: checked
      };

  return (
    <label className="layer-row">

      <input
        type="checkbox"
        {...inputProps}
      />

      <span
        className="layer-color"
        style={{ background: color }}
      ></span>

      <span>{label}</span>

    </label>
  );
}

function Legend({ color, label }) {
  return (
    <div className="legend-item">
      <span
        className="legend-swatch"
        style={{ background: color }}
      ></span>
      {label}
    </div>
  );
}

export default App;

