import { describe, expect, it } from "vitest";

import { buildScreenState, parseAnswer, toHistory } from "./chatHelpers";


const plain = (text) =>
  parseAnswer(text).map(({ list, start, lines }) => ({
    list,
    start,
    lines: lines.map((parts) => parts.map((part) => part.text).join(""))
  }));

describe("parseAnswer", () => {
  it("splits paragraphs, lists and bold text", () => {
    expect(parseAnswer("Use **NDVI**.\n\n- one\n- two")).toEqual([
      {
        list: null,
        start: undefined,
        lines: [[
          { bold: false, text: "Use " },
          { bold: true, text: "NDVI" },
          { bold: false, text: "." }
        ]]
      },
      {
        list: "ul",
        start: undefined,
        lines: [
          [{ bold: false, text: "one" }],
          [{ bold: false, text: "two" }]
        ]
      }
    ]);
  });

  it("keeps the numbers of a list with another list inside", () => {
    expect(plain("1. a\n   - x\n2. b")).toEqual([
      { list: "ol", start: 1, lines: ["a"] },
      { list: "ul", start: undefined, lines: ["x"] },
      { list: "ol", start: 2, lines: ["b"] }
    ]);
  });

  it("does not take a decimal or a minus for a list", () => {
    expect(plain("2.5 is High\n-0.1 is low").map((block) => block.list))
      .toEqual([null]);
  });
});


describe("toHistory", () => {
  const talk = (count) =>
    Array.from({ length: count }, (_, index) => ({
      role: index % 2 ? "assistant" : "user",
      text: String(index)
    }));

  it("sends the latest messages, a question first and last", () => {
    const history = toHistory(talk(21));

    expect(history.length).toBeLessThanOrEqual(12);
    expect(history[0].role).toBe("user");
    expect(history.at(-1)).toEqual({ role: "user", text: "20" });
  });

  it("leaves error notes out", () => {
    expect(toHistory([
      { role: "error", text: "busy" },
      { role: "user", text: "again" }
    ])).toEqual([{ role: "user", text: "again" }]);
  });
});


describe("buildScreenState", () => {
  const screen = {
    year: 2025,
    mode: "2d",
    layers: { baseMap: true, ndvi: true, lst: false },
    environmentPoint: { latitude: 15.17196, longitude: 76.419469 }
  };

  it("works before anything has loaded", () => {
    const text = buildScreenState(screen);

    expect(text).toContain("Selected year: 2025");
    expect(text).toContain("Layers switched on: NDVI");
    expect(text).not.toMatch(/undefined|null|NaN/);
  });

  it("holds the score and its domains", () => {
    const text = buildScreenState({
      ...screen,
      environmentContext: {
        administrative: { taluk: "Sonduru", district: "Ballari District" },
        nearest_mine: { name: "Donimalai", distance_km: 0 }
      },
      situationAssessment: {
        status: "WATCH",
        score: 3,
        reasons: ["AQI is 110."],
        overallRisk: { percent: 56, label: "High" },
        domainRisks: [
          { label: "Air Risk", score: 3.5 },
          { label: "Water Sensitivity", score: null }
        ],
        keyRiskDrivers: [{ label: "Air Risk", risk: { label: "Very High" } }],
        gisIndicators: [
          { label: "Soil Erosion", value: "High", detail: "Class 4" }
        ]
      }
    });

    expect(text).toContain("Nearest lease: Donimalai, 0 km");
    expect(text).toContain("GIS environmental risk: 56% (High)");
    expect(text).toContain("Air Risk 3.5 of 4; Water Sensitivity no data");
  });
});
