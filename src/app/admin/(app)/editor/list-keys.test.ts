import { describe, expect, it } from "vitest";
import { applyOrder, fitKeys, moveKey } from "./list-keys";

describe("list keys", () => {
  it("keeps keys when the length matches", () => {
    const k = ["a", "b"];
    expect(fitKeys(k, 2)).toBe(k);
  });
  it("grows and shrinks to the item count", () => {
    expect(fitKeys(["a"], 3)).toHaveLength(3);
    expect(fitKeys(["a", "b", "c"], 1)).toEqual(["a"]);
  });
  it("reorders items to follow a dragged key order", () => {
    expect(applyOrder(["x", "y", "z"], ["a", "b", "c"], ["c", "a", "b"])).toEqual(["z", "x", "y"]);
  });
  it("swaps a key with its neighbour", () => {
    expect(moveKey(["a", "b", "c"], 0, 1)).toEqual(["b", "a", "c"]);
    expect(moveKey(["a", "b", "c"], 2, -1)).toEqual(["a", "c", "b"]);
  });
});
