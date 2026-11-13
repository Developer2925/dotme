import { describe, expect, it } from "vitest";
import { preview } from "./preview";

const svgOf = (uri: string) => decodeURIComponent(uri.replace(/^data:image\/svg\+xml,/, ""));

describe("preview", () => {
  it("returns an SVG data URI for a landscape card tinted with the accent", () => {
    const uri = preview("#F26A4B");
    expect(uri).toMatch(/^data:image\/svg\+xml,/);
    const svg = svgOf(uri);
    expect(svg).toContain('viewBox="0 0 300 220"');
    expect(svg).toContain("#F26A4B");
    expect(svg).toContain("stroke-dasharray"); // the empty drop area
  });
  it("rejects anything but a 6-digit hex accent (it is interpolated into SVG)", () => {
    for (const bad of ["red", "#fff", '#000000" onload="x', "#GGGGGG"]) expect(() => preview(bad)).toThrow();
  });
});
