import { describe, expect, it } from "vitest";
import { seed } from "@/content/seed";
import { imageIdsIn, orphanIds } from "./refs";

describe("image refs", () => {
  it("collects cover and gallery ids", () => {
    const c = structuredClone(seed);
    c.projects.items[0].cover = { id: "a".repeat(24), w: 1, h: 1, alt: { en: "", ja: "" } };
    c.projects.items[1].gallery = [{ id: "b".repeat(24), w: 1, h: 1, alt: { en: "", ja: "" } }];
    expect(imageIdsIn(c)).toEqual(new Set(["a".repeat(24), "b".repeat(24)]));
    expect(imageIdsIn(seed).size).toBe(0);
  });
  it("orphans are unreferenced and older than the grace period", () => {
    const now = new Date("2026-11-13T12:00:00Z");
    const day = 86_400_000;
    const stored = [
      { id: "old-unused", uploadedAt: new Date(now.getTime() - 2 * day) },
      { id: "new-unused", uploadedAt: new Date(now.getTime() - 60_000) },
      { id: "old-used", uploadedAt: new Date(now.getTime() - 9 * day) },
    ];
    expect(orphanIds(stored, new Set(["old-used"]), now, day)).toEqual(["old-unused"]);
  });
});
