import { describe, expect, it } from "vitest";
import { ICON_KEYS } from "./icon-keys";
import { ICONS } from "./icons";

describe("icon registry", () => {
  it("every key has an svg", () => {
    for (const k of ICON_KEYS) expect(typeof ICONS[k].svg, k).toBe("string");
  });
  it("keys are unique", () => expect(new Set(ICON_KEYS).size).toBe(ICON_KEYS.length));
});
