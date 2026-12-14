import { describe, expect, it } from "vitest";

import recorded from "./__fixtures__/risk-scores.json";
import {
  RISK_WEIGHTS,
  averageValidScores,
  calculateHistoricalGisRisk,
  calculateRiskScores,
  percentFromScore,
  riskLevelFromScore
} from "./risk";


const CLASS_RASTERS = [
  "ndvi",
  "bsi",
  "soil_erosion",
  "drainage_density",
  "air_pollution",
  "apsi",
  "vegetation_loss"
];

// Sample with the given class values; every other raster has no data
function sample(values = {}) {
  return {
    year: 2025,
    rasters: Object.fromEntries(
      CLASS_RASTERS.map((name) => [
        name,
        name in values
          ? { available: true, value: values[name] }
          : { available: false, value: null }
      ])
    )
  };
}

function scores(values, mineDistance = NaN, drainageDistance = NaN) {
  return calculateRiskScores({
    spatialSample: sample(values),
    mineDistance,
    drainageDistance
  });
}


describe("recorded scores of real places, all years", () => {
  it.each(recorded.cases)("$name", ({ context, years }) => {
    expect(years).toHaveLength(6);

    for (const { year, rasters, expected } of years) {
      expect(
        calculateHistoricalGisRisk({ year, rasters }, context)
      ).toEqual(expected);
    }
  });
});


describe("risk levels", () => {
  it.each([
    [0, "Very Low"],
    [0.49, "Very Low"],
    [0.5, "Low"],
    [1.24, "Low"],
    [1.25, "Moderate"],
    [2.24, "Moderate"],
    [2.25, "High"],
    [3.24, "High"],
    [3.25, "Very High"],
    [4, "Very High"],
    [null, "Unavailable"],
    [undefined, "Unavailable"],
    [NaN, "Unavailable"]
  ])("%s is %s", (score, label) => {
    expect(riskLevelFromScore(score).label).toBe(label);
  });
});


describe("class values", () => {
  it.each([
    ["air_pollution", "airPollution", [0, 1, 2, 3, 4]],
    ["apsi", "apsi", [0, 1, 2, 3, 4]],
    ["bsi", "bsi", [0, 1, 2, 3, 4]],
    ["soil_erosion", "soilErosion", [0, 1, 2, 3, 4]],
    ["drainage_density", "drainageDensity", [0, 1, 2, 3, 4]],
    ["ndvi", "ndvi", [4, 3, 2, 1, 0]],
    ["vegetation_loss", "vegetationLoss", [4, 3, 1, 0, 0]]
  ])("%s classes 1 to 5", (raster, indicator, expected) => {
    expect(
      [1, 2, 3, 4, 5].map(
        (value) => scores({ [raster]: value }).indicators[indicator]
      )
    ).toEqual(expected);
  });
});


describe("distances", () => {
  it.each([
    [0, 4], [1, 4], [1.01, 3], [3, 3], [3.01, 2],
    [5, 2], [5.01, 1], [10, 1], [10.01, 0]
  ])("mine at %s km scores %s", (km, expected) => {
    expect(scores({ ndvi: 3 }, km).domains.mining).toBe(expected);
  });

  it.each([
    [0, 4], [0.5, 4], [0.51, 3], [1, 3], [1.01, 2],
    [3, 2], [3.01, 1], [5, 1], [5.01, 0]
  ])("drainage at %s km scores %s", (km, expected) => {
    expect(scores({ ndvi: 3 }, NaN, km).domains.water).toBe(expected);
  });
});


describe("missing data", () => {
  it("gives no score outside the study area, however near a mine is", () => {
    const result = scores({}, 0.2, 0.2);

    expect(result.mapped).toBe(false);
    expect(result.score).toBeNull();
    expect(result.percent).toBeNull();
    expect(Object.values(result.domains)).toEqual(
      [null, null, null, null, null]
    );
  });

  it("labels the trend 'No data' there", () => {
    expect(
      calculateHistoricalGisRisk(
        sample(),
        { nearest_mine: { distance_km: 0.2 } }
      )
    ).toMatchObject({ percent: null, label: "No data", level: "unknown" });
  });

  it("copes with no sample and no context", () => {
    expect(calculateHistoricalGisRisk(null, null).score).toBeNull();
    expect(calculateHistoricalGisRisk({}, {}).score).toBeNull();
  });

  it("uses the other indicator when one of a pair is missing", () => {
    expect(scores({ bsi: 5 }).domains.soil).toBe(4);
    expect(scores({ bsi: 5, soil_erosion: 1 }).domains.soil).toBe(2);
  });

  it("shares the weight of missing domains among the rest", () => {
    // Air 4 and vegetation 0: (4 * 0.25 + 0 * 0.20) / 0.45
    const result = scores({ air_pollution: 5, ndvi: 5 });

    expect(result.score).toBeCloseTo(1 / 0.45, 10);
    expect(result.percent).toBe(56);
  });

  it("does not treat an unknown mine distance as 0 km", () => {
    expect(
      calculateHistoricalGisRisk(
        sample({ ndvi: 3 }),
        { nearest_mine: { distance_km: null } }
      ).domains.mining
    ).toBeNull();
  });
});


describe("totals", () => {
  it("has weights that add up to 1", () => {
    expect(
      Object.values(RISK_WEIGHTS).reduce((a, b) => a + b, 0)
    ).toBeCloseTo(1, 10);
  });

  it("runs from 0% to 100%", () => {
    const best = {
      ndvi: 5, vegetation_loss: 5, bsi: 1, soil_erosion: 1,
      drainage_density: 1, air_pollution: 1, apsi: 1
    };
    const worst = {
      ndvi: 1, vegetation_loss: 1, bsi: 5, soil_erosion: 5,
      drainage_density: 5, air_pollution: 5, apsi: 5
    };

    expect(scores(best, 50, 50).percent).toBe(0);
    expect(scores(worst, 0, 0).percent).toBe(100);
  });

  it("averages only real numbers", () => {
    expect(averageValidScores([4, null, 2, NaN, undefined])).toBe(3);
    expect(averageValidScores([null])).toBeNull();
  });

  it("rounds percentages", () => {
    expect(percentFromScore(1.95)).toBe(49);
    expect(percentFromScore(null)).toBeNull();
  });
});
