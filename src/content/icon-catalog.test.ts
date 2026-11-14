import { describe, expect, it } from "vitest";
import { catalog, iconSvg, searchCatalog } from "./icon-catalog";

describe("icon catalog", () => {
  it("lists thousands of icons with names", () => {
    const all = catalog();
    expect(all.length).toBeGreaterThan(5000);
    expect(all.find((i) => i.slug === "postgresql")?.title).toBe("PostgreSQL");
  });
  it("reads an icon's SVG as text, preferring the single-colour variant", () => {
    const svg = iconSvg("postgresql");
    expect(svg?.startsWith("<svg")).toBe(true);
    expect(svg?.endsWith("</svg>")).toBe(true);
  });
  it("refuses anything that is not a plain icon name", () => {
    for (const bad of ["../../package", "Post", "a/b", "", "x".repeat(70)]) expect(iconSvg(bad)).toBeNull();
    expect(iconSvg("no-such-icon-zz")).toBeNull();
  });
  it("search ranks exact and prefix matches first, case-insensitive", () => {
    const r = searchCatalog("PostgreSQL");
    expect(r[0].slug).toBe("postgresql");
    expect(searchCatalog("post").every((i) => /post/i.test(i.slug + i.title))).toBe(true);
    expect(searchCatalog("post", 5)).toHaveLength(5);
    expect(searchCatalog("  ")).toEqual([]);
  });
});
