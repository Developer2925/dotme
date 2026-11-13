import { describe, expect, it } from "vitest";
import { RETENTION, cutoff } from "./inbox";

describe("retention cutoff", () => {
  it("subtracts whole days", () => expect(cutoff(180, new Date("2026-11-13T00:00:00Z")).toISOString()).toBe("2026-05-17T00:00:00.000Z"));
  it("rejects values outside the allowed range", () => {
    expect(() => cutoff(RETENTION.min - 1, new Date())).toThrow();
    expect(() => cutoff(RETENTION.max + 1, new Date())).toThrow();
    expect(() => cutoff(1.5, new Date())).toThrow();
    expect(() => cutoff(Number.NaN, new Date())).toThrow();
  });
});
