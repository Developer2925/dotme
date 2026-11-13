import { describe, expect, it } from "vitest";
import { displacementMap } from "./glass-math";

const px = (m: { data: Uint8ClampedArray }, w: number, x: number, y: number) => {
  const i = (y * w + x) * 4;
  return { r: m.data[i], g: m.data[i + 1], a: m.data[i + 3] };
};
const W = 200;
const H = 48;
const opts = { radius: 24, bezel: 14, zoom: 1.1 };

describe("displacementMap", () => {
  const m = displacementMap(W, H, opts);

  it("is W*H RGBA, fully opaque, with a positive scale", () => {
    expect(m.data.length).toBe(W * H * 4);
    expect(px(m, W, 100, 24).a).toBe(255);
    expect(m.scale).toBeGreaterThan(0);
  });
  it("leaves the exact centre neutral (no shift)", () => {
    const c = px(m, W, 100, 24);
    expect(Math.abs(c.r - 128)).toBeLessThanOrEqual(2);
    expect(Math.abs(c.g - 128)).toBeLessThanOrEqual(2);
  });
  it("samples from further inside near each edge (left edge reads right, right edge reads left)", () => {
    expect(px(m, W, 1, 24).r).toBeGreaterThan(140);
    expect(px(m, W, W - 2, 24).r).toBeLessThan(116);
  });
  it("pulls top and bottom edges toward the middle row", () => {
    expect(px(m, W, 100, 0).g).toBeGreaterThan(128);
    expect(px(m, W, 100, H - 1).g).toBeLessThan(128);
  });
  it("is mirror-symmetric left to right", () => {
    const l = px(m, W, 30, 10).r - 128;
    const r = 128 - px(m, W, W - 1 - 30, 10).r;
    expect(Math.abs(l - r)).toBeLessThanOrEqual(2);
  });
  it("zoom 1 with no bezel is all neutral", () => {
    const flat = displacementMap(60, 30, { radius: 15, bezel: 0, zoom: 1 });
    expect(px(flat, 60, 3, 15).r).toBe(128);
  });
});
