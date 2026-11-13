import { describe, expect, it } from "vitest";
import { activeStep, progressBetween } from "./scroll-math";

describe("progressBetween", () => {
  it("0 before start", () => expect(progressBetween(50, 100, 300)).toBe(0));
  it("1 after end", () => expect(progressBetween(400, 100, 300)).toBe(1));
  it("linear inside", () => expect(progressBetween(200, 100, 300)).toBe(0.5));
  it("zero-length range is 0 before and 1 at/after", () => {
    expect(progressBetween(99, 100, 100)).toBe(0);
    expect(progressBetween(100, 100, 100)).toBe(1);
  });
});

describe("activeStep", () => {
  it("first step at 0", () => expect(activeStep(0, 4)).toBe(0));
  it("last step at 1", () => expect(activeStep(1, 4)).toBe(3));
  it("evenly split", () => {
    expect(activeStep(0.3, 4)).toBe(1);
    expect(activeStep(0.6, 4)).toBe(2);
  });
  it("handles a single step", () => expect(activeStep(0.7, 1)).toBe(0));
});
