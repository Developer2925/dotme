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
  it("reads icons whose SVG starts with an XML declaration or comment", () => {
    for (const slug of ["authy", "aws-amazon-athena", "apache-zookeeper"]) {
      const svg = iconSvg(slug);
      expect(svg?.startsWith("<svg"), slug).toBe(true);
      expect(svg?.endsWith("</svg>"), slug).toBe(true);
    }
  });
  it("every catalog icon has a usable SVG", () => {
    expect(catalog().filter((i) => !iconSvg(i.slug)).map((i) => i.slug)).toEqual([]);
  });
  it("reads the full-colour variant on request, falling back to what exists", () => {
    const color = iconSvg("postgresql", true);
    expect(color?.startsWith("<svg")).toBe(true);
    expect(color).not.toBe(iconSvg("postgresql"));
    expect(iconSvg("authy", true)).toBe(iconSvg("authy")); // only one variant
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
