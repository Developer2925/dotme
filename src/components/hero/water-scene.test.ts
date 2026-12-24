import { describe, expect, it } from "vitest";
import { sceneLayout, simWidth } from "./water-scene";

const rect = (x: number, y: number, w: number, h: number) => ({ left: x, top: y, width: w, height: h });

describe("sceneLayout", () => {
  it("centres the disc on the avatar face, in canvas pixels", () => {
    const l = sceneLayout(rect(0, 0, 1440, 900), rect(800, 200, 500, 500), 1);
    expect(l.cx).toBe(1050);
    expect(l.cy).toBeCloseTo(200 + 500 * 0.26);
    expect(l.r).toBeCloseTo(500 * 0.366);
  });

  it("is relative to the hero, not the viewport, and scales by dpr", () => {
    const l = sceneLayout(rect(0, -300, 1000, 800), rect(400, -100, 200, 200), 2);
    expect(l.cx).toBe(1000); // (400 + 100) * 2
    expect(l.cy).toBeCloseTo((200 + 200 * 0.26) * 2);
  });

  it("falls back to the right half when the avatar is not measurable", () => {
    const l = sceneLayout(rect(0, 0, 1200, 800), rect(0, 0, 0, 0), 1);
    expect(l.cx).toBe(900);
    expect(l.r).toBeGreaterThan(0);
  });
});

describe("simWidth", () => {
  it("uses a smaller grid on narrow screens", () => {
    expect(simWidth(390)).toBe(384);
    expect(simWidth(1440)).toBe(512);
  });
});
