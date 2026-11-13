import { describe, expect, it } from "vitest";
import { arcPath, fitSize, scrollSteps, segmentFor, SCROLL_PER_ITEM, stepDirection, stripStart, trackHeight, wrapIndex } from "./orbit-math";

describe("orbit math", () => {
  it("wrapIndex wraps both ways", () => {
    expect(wrapIndex(7, 7)).toBe(0);
    expect(wrapIndex(-1, 7)).toBe(6);
    expect(wrapIndex(3, 0)).toBe(0);
  });
  it("stepDirection takes the short way round", () => {
    expect(stepDirection(0, 1, 7)).toBe(1);
    expect(stepDirection(0, 6, 7)).toBe(-1);
  });
  it("scrollSteps without loop is n-1, never negative", () => {
    expect(scrollSteps(7, false)).toBe(6);
    expect(scrollSteps(0, false)).toBe(0);
    expect(scrollSteps(7, true)).toBe(7);
  });
  it("segmentFor maps dish 0 to the last stretch only when looping past halfway", () => {
    expect(segmentFor(0, 5, 7, true)).toBe(7);
    expect(segmentFor(0, 5, 7, false)).toBe(0);
  });
  it("stripStart keeps the current thumbnail in view", () => {
    expect(stripStart(0, 7, 4)).toBe(0);
    expect(stripStart(6, 7, 4)).toBe(3);
    expect(stripStart(3, 3, 4)).toBe(0);
  });
  it("fitSize caps at max and shrinks long lines", () => {
    expect(fitSize(3, 56, 330, 0.56)).toBe(56);
    expect(fitSize(30, 56, 330, 0.56)).toBeCloseTo(330 / (30 * 0.56));
  });
  it("arcPath is a closed path", () => {
    const d = arcPath(40, 100, 0, 0, 100, 10, 4);
    expect(d.startsWith("M")).toBe(true);
    expect(d.endsWith("Z")).toBe(true);
  });

  it("trackHeight: one stage plus one stretch of scroll per item change", () => {
    expect(trackHeight(7)).toBe(`calc(100svh * ${1 + 6 * SCROLL_PER_ITEM})`);
    expect(trackHeight(1)).toBe("calc(100svh * 1)");
    expect(trackHeight(0)).toBe("calc(100svh * 1)");
    expect(trackHeight(3, "80vh")).toBe(`calc(80vh * ${1 + 2 * SCROLL_PER_ITEM})`);
  });
});
