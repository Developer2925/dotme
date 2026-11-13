import { describe, expect, it } from "vitest";
import { initialNavState, nextNavState } from "./scroll-state";

describe("nextNavState", () => {
  it("visible and expanded at top", () =>
    expect(nextNavState(initialNavState, 0)).toEqual({ y: 0, hidden: false, compact: false }));
  it("compacts past 120px", () =>
    expect(nextNavState({ y: 100, hidden: false, compact: false }, 130).compact).toBe(true));
  it("hides scrolling down past threshold", () =>
    expect(nextNavState({ y: 300, hidden: false, compact: true }, 400).hidden).toBe(true));
  it("shows scrolling up", () =>
    expect(nextNavState({ y: 400, hidden: true, compact: true }, 380).hidden).toBe(false));
  it("ignores jitter under 8px and keeps last y anchor", () =>
    expect(nextNavState({ y: 400, hidden: true, compact: true }, 396)).toEqual({ y: 400, hidden: true, compact: true }));
  it("never hides near top", () =>
    expect(nextNavState({ y: 40, hidden: false, compact: false }, 90).hidden).toBe(false));
  it("shows again when bounced to top", () =>
    expect(nextNavState({ y: 500, hidden: true, compact: true }, 0).hidden).toBe(false));
});
