import { describe, expect, it } from "vitest";
import { diffPaths } from "./diff";

describe("diffPaths", () => {
  it("lists changed leaves with before/after", () => {
    expect(diffPaths({ a: { en: "x", ja: "y" }, b: [1, 2] }, { a: { en: "x", ja: "z" }, b: [1] })).toEqual([
      { path: "a.ja", before: "y", after: "z" },
      { path: "b.1", before: "2", after: "" },
    ]);
  });
  it("is empty for equal values", () => expect(diffPaths({ a: [1] }, { a: [1] })).toEqual([]));
});
