import { describe, expect, it } from "vitest";
import { alignmentCenters, inFinder, inLogo, qrMatrix } from "./qr";

describe("qrMatrix", () => {
  const m = qrMatrix("https://example.com/ja");
  const n = m.length;
  it("is square, at least version 1, and deterministic", () => {
    expect(n).toBeGreaterThanOrEqual(21);
    expect(m.every((row) => row.length === n)).toBe(true);
    expect(qrMatrix("https://example.com/ja")).toEqual(m);
  });
  it("has the finder pattern ring in each corner", () => {
    for (const [r, c] of [
      [0, 0],
      [0, n - 7],
      [n - 7, 0],
    ])
      expect([m[r][c], m[r + 1][c + 1], m[r + 3][c + 3]]).toEqual([true, false, true]);
  });
});

describe("zones", () => {
  it("finders cover the three corners, not the fourth", () => {
    expect(inFinder(0, 0, 29)).toBe(true);
    expect(inFinder(6, 28, 29)).toBe(true);
    expect(inFinder(28, 0, 29)).toBe(true);
    expect(inFinder(28, 28, 29)).toBe(false);
  });
  it("logo zone is the centre only", () => {
    expect(inLogo(14, 14, 29)).toBe(true);
    expect(inLogo(0, 14, 29)).toBe(false);
    expect(inLogo(14, 20, 29)).toBe(false);
  });
});

describe("alignmentCenters", () => {
  it("matches the spec table", () => {
    expect(alignmentCenters(21)).toEqual([]); // version 1 has none
    expect(alignmentCenters(25)).toEqual([[18, 18]]); // version 2
    expect(alignmentCenters(45).length).toBe(6); // version 7: 6, 22, 38 → 9 minus 3 under finders
    expect(alignmentCenters(45)).toContainEqual([22, 22]);
  });
  it("each centre is a dark module ringed by light then dark", () => {
    const m = qrMatrix("https://example.com/ja/projects/a-longer-path-for-version-four");
    for (const [r, c] of alignmentCenters(m.length)) expect([m[r][c], m[r - 1][c], m[r - 2][c]]).toEqual([true, false, true]);
  });
});
