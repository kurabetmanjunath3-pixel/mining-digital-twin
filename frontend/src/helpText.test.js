import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { HELP_GROUPS, getHelp } from "./helpText";


const items = HELP_GROUPS.flatMap((group) => group.items);

const appSource =
  readFileSync(new URL("./App.jsx", import.meta.url), "utf8");

const usedIds = [
  ...appSource.matchAll(/\b(?:data-help|help)="([^"]+)"/g)
].map((match) => match[1]);


describe("helper texts", () => {
  it("gives every item its own id and a text", () => {
    expect(new Set(items.map((item) => item.id)).size)
      .toBe(items.length);

    for (const item of items) {
      expect(item.label, item.id).toBeTruthy();
      expect(item.text, item.id).toBeTruthy();
    }
  });

  it("has a text for every helper used in the app", () => {
    const missing = usedIds.filter((id) => !getHelp(id));
    expect(missing).toEqual([]);
  });

  it("lists no helper that the app does not use", () => {
    const unused =
      items.map((item) => item.id)
        .filter((id) => !usedIds.includes(id));
    expect(unused).toEqual([]);
  });

  it("covers every map layer toggle", () => {
    const toggles = appSource.match(/<Layer\b/g).length;
    const helped =
      new Set(usedIds.filter((id) => id.startsWith("layer-")));
    expect(helped.size).toBe(toggles);
  });
});
