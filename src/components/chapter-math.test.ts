import { describe, expect, it } from "vitest";
import { chapterOffsets, evenTicks, falloff } from "./chapter-math";

describe("chapter mapping", () => {
  it("spaces ticks evenly", () => expect(evenTicks(3)).toEqual([0, 0.5, 1]));
  it("clamps offsets to the scroll range and keeps them non-decreasing", () => {
    expect(chapterOffsets([0, 300, 250, 1200], 1000)).toEqual([0, 300, 300, 1000]);
  });
});

describe("falloff", () => {
  it("is 1 at the pointer and 0 at or past the radius", () => {
    expect(falloff(0, 4)).toBe(1);
    expect(falloff(4, 4)).toBe(0);
    expect(falloff(-9, 4)).toBe(0);
  });
  it("is symmetric and halves at half the radius", () => {
    expect(falloff(2, 4)).toBeCloseTo(0.5);
    expect(falloff(-1.3, 4)).toBeCloseTo(falloff(1.3, 4));
  });
});
