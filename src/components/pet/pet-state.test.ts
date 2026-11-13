import { describe, expect, it } from "vitest";
import { IDLE_SIT_MS, IDLE_SLEEP_MS, pickPose, shouldShowBubble, walkFrame } from "./pet-state";

const base = { scrolling: false, idleMs: 0, bubbleOpen: false, happy: false, frame: 0 };

describe("pickPose", () => {
  it("standing still just after scrolling stops → idle", () => expect(pickPose({ ...base, idleMs: 100 })).toBe("idle"));
  it("sits after 600 ms of stillness", () => expect(pickPose({ ...base, idleMs: IDLE_SIT_MS })).toBe("sit"));
  it("sleeps after 20 s of stillness", () => expect(pickPose({ ...base, idleMs: IDLE_SLEEP_MS })).toBe("sleep"));
  it("walks while scrolling, alternating frames", () => {
    expect(pickPose({ ...base, scrolling: true, frame: 0 })).toBe("walk-1");
    expect(pickPose({ ...base, scrolling: true, frame: 1 })).toBe("walk-2");
  });
  it("points while a bubble is open", () => expect(pickPose({ ...base, idleMs: 5000, bubbleOpen: true })).toBe("point"));
  it("walking beats pointing", () => expect(pickPose({ ...base, scrolling: true, bubbleOpen: true })).toBe("walk-1"));
  it("happy beats everything", () => expect(pickPose({ ...base, scrolling: true, bubbleOpen: true, happy: true })).toBe("happy"));
  it("a sleeping pet wakes to point when a bubble opens", () =>
    expect(pickPose({ ...base, idleMs: IDLE_SLEEP_MS + 1, bubbleOpen: true })).toBe("point"));
});

describe("walkFrame", () => {
  it("alternates", () => {
    expect([0, 1, 2, 3].map(walkFrame)).toEqual([0, 1, 0, 1]);
  });
});

describe("shouldShowBubble", () => {
  it("shows a section once", () => {
    const shown = new Set<string>();
    expect(shouldShowBubble("about", shown, false)).toBe(true);
    shown.add("about");
    expect(shouldShowBubble("about", shown, false)).toBe(false);
  });
  it("never shows when quiet", () => expect(shouldShowBubble("skills", new Set(), true)).toBe(false));
});
