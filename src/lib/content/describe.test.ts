import { describe, expect, it } from "vitest";
import { describeChanges } from "./describe";

const A = "a".repeat(24);
const B = "b".repeat(24);
const img = (id: string, alt = "") => ({ id, w: 800, h: 500, alt: { en: alt, ja: "" } });
const proj = (over: Record<string, unknown> = {}) => ({
  slug: "alpha",
  title: "Alpha",
  summary: { en: "old", ja: "" },
  cover: null,
  gallery: [],
  ...over,
});
const doc = (items: unknown[]) => ({ projects: { items, custom: [] } });

describe("describeChanges", () => {
  it("names the item instead of its array index", () => {
    const out = describeChanges(doc([proj()]), doc([proj({ summary: { en: "new", ja: "" } })]));
    expect(out).toEqual([{ trail: ["Projects", "Alpha", "Summary", "EN"], kind: "changed", before: "old", after: "new" }]);
  });

  it("shows a new cover as an image, not JSON", () => {
    const out = describeChanges(doc([proj()]), doc([proj({ cover: img(A) })]));
    expect(out).toEqual([{ trail: ["Projects", "Alpha", "Cover"], kind: "added", before: "", after: "", image: { before: null, after: A } }]);
  });

  it("collapses a replaced cover (id, w, h) into one change", () => {
    const next = { ...img(B), w: 400, h: 900 };
    const out = describeChanges(doc([proj({ cover: img(A) })]), doc([proj({ cover: next })]));
    expect(out).toEqual([{ trail: ["Projects", "Alpha", "Cover"], kind: "changed", before: "", after: "", image: { before: A, after: B } }]);
  });

  it("keeps alt-text edits as their own text change", () => {
    const out = describeChanges(doc([proj({ cover: img(A) })]), doc([proj({ cover: img(A, "Home screen") })]));
    expect(out).toEqual([{ trail: ["Projects", "Alpha", "Cover", "Alt", "EN"], kind: "added", before: "", after: "Home screen" }]);
  });

  it("shows an added item by name, without raw JSON", () => {
    const out = describeChanges(doc([]), doc([proj({ title: "Beta" })]));
    expect(out).toEqual([{ trail: ["Projects", "Beta"], kind: "added", before: "", after: "" }]);
  });

  it("shows a removed gallery image as an image", () => {
    const out = describeChanges(doc([proj({ gallery: [img(A), img(B)] })]), doc([proj({ gallery: [img(A)] })]));
    expect(out).toEqual([{ trail: ["Projects", "Alpha", "Gallery", "Image 2"], kind: "removed", before: "", after: "", image: { before: B, after: null } }]);
  });

  it("treats null as empty", () => {
    const a = { hero: { tools: [{ id: "tool01", label: "Git", icon: null }] } };
    const b = { hero: { tools: [{ id: "tool01", label: "Git", icon: "git" }] } };
    expect(describeChanges(a, b)).toEqual([{ trail: ["Hero", "Tools", "Git", "Icon"], kind: "added", before: "", after: "git" }]);
  });
});
