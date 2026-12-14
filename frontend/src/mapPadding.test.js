import { describe, expect, it } from "vitest";

import { getMapPadding } from "./mapPadding";

const rect = (left, top, right, bottom) => ({ left, top, right, bottom });

describe("getMapPadding", () => {
  it("keeps a plain margin when nothing covers the map", () => {
    expect(getMapPadding(rect(250, 66, 1006, 668))).toEqual(
      { top: 48, right: 48, bottom: 48, left: 48 }
    );
  });

  it("ignores panels beside the map and hidden panels", () => {
    expect(
      getMapPadding(rect(250, 66, 1006, 668), [
        rect(0, 66, 250, 668),
        rect(1006, 66, 1366, 668),
        rect(0, 0, 0, 0)
      ])
    ).toEqual({ top: 48, right: 48, bottom: 48, left: 48 });
  });

  it("keeps clear of a panel on the right", () => {
    expect(
      getMapPadding(rect(0, 0, 1000, 600), [rect(700, 50, 990, 580)]).right
    ).toBe(348);
  });

  it("keeps clear of a sheet at the bottom of a phone", () => {
    const padding = getMapPadding(
      rect(0, 100, 375, 700),
      [rect(0, 500, 375, 700)]
    );

    expect(padding.bottom).toBeGreaterThanOrEqual(200);
    expect(padding.left).toBeLessThan(48);
  });

  it.each([
    [158, 858], [250, 646], [375, 300], [320, 150], [1950, 1274]
  ])("always leaves room on a %s x %s map", (width, height) => {
    const padding = getMapPadding(rect(0, 0, width, height), [
      rect(0, 0, width, height),
      rect(0, 0, width * 0.9, height),
      rect(0, height * 0.2, width, height)
    ]);

    expect(width - padding.left - padding.right)
      .toBeGreaterThanOrEqual(width * 0.4 - 1);
    expect(height - padding.top - padding.bottom)
      .toBeGreaterThanOrEqual(height * 0.4 - 1);
  });
});
