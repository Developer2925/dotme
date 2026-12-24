import { describe, expect, it } from "vitest";
import { degreesFor, dragAngle, frameFor, snap } from "./turntable-math";

describe("turntable math", () => {
  it("40px of drag is one 45° step", () => {
    expect(dragAngle(0, 40)).toBe(45);
    expect(dragAngle(90, -80)).toBe(0);
  });
  it("turning right shows the 315° artwork first, and wraps both ways", () => {
    expect(frameFor(0)).toBe(0);
    expect(frameFor(45)).toBe(7);
    expect(frameFor(-45)).toBe(1);
    expect(frameFor(360)).toBe(0);
    expect(frameFor(-765)).toBe(1); // -720 - 45
  });
  it("rounds mid-drag angles to the nearest frame", () => {
    expect(frameFor(22)).toBe(0);
    expect(frameFor(23)).toBe(7);
  });
  it("reads 0–315 for the slider value, whatever the winding", () => {
    expect(degreesFor(45)).toBe(45);
    expect(degreesFor(-45)).toBe(315);
    expect(degreesFor(405)).toBe(45);
  });
  it("snaps to the nearest step on release", () => {
    expect(snap(61)).toBe(45);
    expect(snap(-70)).toBe(-90);
  });
});
