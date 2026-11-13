import { describe, expect, it } from "vitest";
import { chapterOffsets, evenTicks, pointerFraction, railToScroll } from "./chapter-math";

describe("pointerFraction", () => {
  it("maps the pointer to 0–1 along the rail and clamps outside it", () => {
    expect(pointerFraction(100, 100, 400)).toBe(0);
    expect(pointerFraction(300, 100, 400)).toBe(0.5);
    expect(pointerFraction(500, 100, 400)).toBe(1);
    expect(pointerFraction(0, 100, 400)).toBe(0);
    expect(pointerFraction(900, 100, 400)).toBe(1);
  });
  it("is 0 for a zero-height rail", () => expect(pointerFraction(10, 0, 0)).toBe(0));
});

describe("chapter mapping", () => {
  it("spaces ticks evenly", () => expect(evenTicks(3)).toEqual([0, 0.5, 1]));
  it("clamps offsets to the scroll range and keeps them non-decreasing", () => {
    expect(chapterOffsets([0, 300, 250, 1200], 1000)).toEqual([0, 300, 300, 1000]);
  });
  it("maps each gap between ticks onto one chapter", () => {
    const offsets = [0, 100, 900, 1000]; // a short, a long and a short chapter
    expect(railToScroll(0, offsets)).toBe(0);
    expect(railToScroll(1 / 3, offsets)).toBeCloseTo(100);
    expect(railToScroll(0.5, offsets)).toBeCloseTo(500); // halfway through the long chapter
    expect(railToScroll(1, offsets)).toBe(1000);
    expect(railToScroll(2, offsets)).toBe(1000);
  });
});
