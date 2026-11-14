import { describe, expect, it, vi } from "vitest";
import { barValue, settleAll } from "./preload";

describe("settleAll", () => {
  it("reports every task and treats a failure as done", async () => {
    const seen: number[] = [];
    await settleAll([Promise.resolve(1), Promise.reject(new Error("x")), Promise.resolve(3)], (d) => seen.push(d), 1000);
    expect(seen).toEqual([0, 1, 2, 3]);
  });
  it("gives up after maxMs when a task never settles", async () => {
    vi.useFakeTimers();
    const p = settleAll([new Promise(() => {})], () => {}, 500);
    await vi.advanceTimersByTimeAsync(500);
    await expect(p).resolves.toBeUndefined();
    vi.useRealTimers();
  });
});

describe("barValue", () => {
  it("starts with a head start and ends at 1", () => {
    expect(barValue(0, 10)).toBeCloseTo(0.08);
    expect(barValue(10, 10)).toBeCloseTo(1);
  });
  it("never goes backwards", () => {
    expect(barValue(1, 10, 0.9)).toBe(0.9);
  });
});
