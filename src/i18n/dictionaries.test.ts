import { describe, expect, it } from "vitest";
import en from "./dictionaries/en";
import ja from "./dictionaries/ja";

function leaves(obj: unknown, prefix = ""): [string, unknown][] {
  if (obj && typeof obj === "object") {
    return Object.entries(obj).flatMap(([k, v]) => leaves(v, prefix ? `${prefix}.${k}` : k));
  }
  return [[prefix, obj]];
}

describe("dictionaries", () => {
  it("ja has exactly the same keys as en", () => {
    expect(leaves(ja).map(([k]) => k).sort()).toEqual(leaves(en).map(([k]) => k).sort());
  });
  it("no empty strings", () => {
    for (const [k, v] of [...leaves(en), ...leaves(ja)]) {
      expect(typeof v === "string" && v.trim().length > 0, k).toBe(true);
    }
  });
});
