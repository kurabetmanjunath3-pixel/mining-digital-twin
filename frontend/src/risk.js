// ======================================================
// GIS ENVIRONMENTAL RISK SCORING
//
// The only place where map values become risk scores. The
// situation assessment, the historical trend and the what-if
// scenario all use it. Plain functions: no React, no fetch.
//
// Every score runs from 0 (very low) to 4 (very high).
// null means "no data" and is left out of the averages.
// ======================================================

export const RISK_WEIGHTS = {
  air: 0.25,
  vegetation: 0.20,
  soil: 0.20,
  water: 0.15,
  mining: 0.20
};

export const NO_MAPPED_DATA_LABEL =
  "Outside study area / no data";


export function riskLevelFromScore(score) {
  if (!Number.isFinite(score)) {
    return { label: "Unavailable", level: "unknown" };
  }
  if (score >= 3.25) {
    return { label: "Very High", level: "very-high" };
  }
  if (score >= 2.25) {
    return { label: "High", level: "high" };
  }
  if (score >= 1.25) {
    return { label: "Moderate", level: "moderate" };
  }
  if (score >= 0.5) {
    return { label: "Low", level: "low" };
  }
  return { label: "Very Low", level: "very-low" };
}


export function averageValidScores(values) {
  const valid =
    values.filter((value) => Number.isFinite(value));

  if (valid.length === 0) {
    return null;
  }

  return (
    valid.reduce((total, value) => total + value, 0) /
    valid.length
  );
}


export function percentFromScore(score) {
  return Number.isFinite(score)
    ? Math.round((score / 4) * 100)
    : null;
}


// With no mapped raster value at the point there is nothing
// to base a risk on, so distance to mines/drainage alone
// must not produce a score
export function hasMappedData(spatialSample) {
  return Object.values(
    spatialSample?.rasters || {}
  ).some((raster) => raster?.available);
}


const clampScore = (score) =>
  Math.max(0, Math.min(4, score));


// Class number of an available raster sample, otherwise null
function classValue(raster) {
  if (!raster?.available) {
    return null;
  }
  const value = Number(raster.value);
  return Number.isFinite(value) ? value : null;
}


// Classes 1-5 where 5 is the worst
function risingClassRisk(raster) {
  const value = classValue(raster);
  return value === null ? null : clampScore(value - 1);
}


// NDVI classes 1-5 where 1 (least vegetation) is the worst
function ndviClassRisk(raster) {
  const value = classValue(raster);
  return value === null ? null : clampScore(5 - value);
}


// 1 severe loss, 2 moderate loss, 3 stable, 4-5 gain
const VEGETATION_LOSS_RISK = { 1: 4, 2: 3, 3: 1, 4: 0, 5: 0 };

function vegetationLossClassRisk(raster) {
  return VEGETATION_LOSS_RISK[classValue(raster)] ?? null;
}


// limits: distances in km up to which the risk is 4, 3, 2, 1
function proximityRisk(distanceKm, limits) {
  if (!Number.isFinite(distanceKm)) {
    return null;
  }
  const step =
    limits.findIndex((limit) => distanceKm <= limit);
  return step === -1 ? 0 : 4 - step;
}

const DRAINAGE_LIMITS_KM = [0.5, 1, 3, 5];
const MINE_LIMITS_KM = [1, 3, 5, 10];


// ======================================================
// ALL SCORES FOR ONE POINT AND YEAR
// mineDistance / drainageDistance: km, NaN when unknown
// ======================================================

export function calculateRiskScores({
  spatialSample,
  mineDistance,
  drainageDistance
}) {
  const rasters = spatialSample?.rasters || {};
  const mapped = hasMappedData(spatialSample);

  const indicators = {
    airPollution: risingClassRisk(rasters.air_pollution),
    apsi: risingClassRisk(rasters.apsi),
    ndvi: ndviClassRisk(rasters.ndvi),
    vegetationLoss: vegetationLossClassRisk(rasters.vegetation_loss),
    bsi: risingClassRisk(rasters.bsi),
    soilErosion: risingClassRisk(rasters.soil_erosion),
    drainageDensity: risingClassRisk(rasters.drainage_density),
    drainageProximity: mapped
      ? proximityRisk(drainageDistance, DRAINAGE_LIMITS_KM)
      : null,
    mineProximity: mapped
      ? proximityRisk(mineDistance, MINE_LIMITS_KM)
      : null
  };

  const domains = {
    air: averageValidScores([
      indicators.airPollution,
      indicators.apsi
    ]),
    vegetation: averageValidScores([
      indicators.ndvi,
      indicators.vegetationLoss
    ]),
    soil: averageValidScores([
      indicators.bsi,
      indicators.soilErosion
    ]),
    water: averageValidScores([
      indicators.drainageDensity,
      indicators.drainageProximity
    ]),
    mining: indicators.mineProximity
  };

  const score = weightedRiskScore(domains);

  return {
    mapped,
    indicators,
    domains,
    score,
    percent: percentFromScore(score)
  };
}


// Weighted mean of the domains that have a score
export function weightedRiskScore(domains) {
  const valid =
    Object.keys(RISK_WEIGHTS)
      .filter((key) => Number.isFinite(domains[key]));

  const totalWeight =
    valid.reduce((total, key) => total + RISK_WEIGHTS[key], 0);

  if (totalWeight === 0) {
    return null;
  }

  return (
    valid.reduce(
      (total, key) => total + domains[key] * RISK_WEIGHTS[key],
      0
    ) / totalWeight
  );
}


// ======================================================
// ONE YEAR OF THE HISTORICAL RISK TREND
// ======================================================

export function calculateHistoricalGisRisk(
  spatialSample,
  environmentContext
) {
  const { mapped, domains, score, percent } =
    calculateRiskScores({
      spatialSample,
      // ?? NaN: Number(null) would be 0 km
      mineDistance: Number(
        environmentContext?.nearest_mine?.distance_km ?? NaN
      ),
      drainageDistance: Number(
        environmentContext?.nearest_drainage?.distance_km ?? NaN
      )
    });

  const risk = riskLevelFromScore(score);

  return {
    year: spatialSample?.year,
    score,
    percent,
    label: mapped ? risk.label : "No data",
    level: risk.level,
    domains
  };
}
