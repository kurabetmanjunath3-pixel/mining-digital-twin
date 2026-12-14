import { describe, expect, it } from "vitest";

import { sameSiteUrl, toCsvCell } from "./watchlist";

describe("toCsvCell", () => {
  it.each([
    ["=1+1", `"'=1+1"`],
    ["+91 98", `"'+91 98"`],
    ["-cmd", `"'-cmd"`],
    ["-2+3", `"'-2+3"`],
    ["@SUM(A1)", `"'@SUM(A1)"`],
    ["  =1+1", `"'  =1+1"`],
    ["\t=1", `"'\t=1"`],
    ['=HYPERLINK("x")', `"'=HYPERLINK(""x"")"`]
  ])("makes %j plain text", (value, cell) => {
    expect(toCsvCell(value)).toBe(cell);
  });

  it.each([
    [-2, '"-2"'],
    ["-15.17196", '"-15.17196"'],
    ["Check the pit - again", '"Check the pit - again"'],
    ['say "hi"', '"say ""hi"""'],
    [null, '""'],
    [0, '"0"']
  ])("leaves %j as it is", (value, cell) => {
    expect(toCsvCell(value)).toBe(cell);
  });
});

describe("sameSiteUrl", () => {
  it("changes only a local development address", () => {
    expect(sameSiteUrl("http://127.0.0.1:8001", "localhost"))
      .toBe("http://localhost:8001");
    expect(sameSiteUrl("https://example.org", "example.org"))
      .toBe("https://example.org");
  });
});
