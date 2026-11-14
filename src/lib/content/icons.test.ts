import { describe, expect, it } from "vitest";
import { seed } from "@/content/seed";
import { imageIdsIn } from "@/lib/images/refs";
import { iconMaskFor, iconRefsIn, unknownIcons } from "./icons";

const A = "a".repeat(24);

describe("iconMaskFor", () => {
  it("draws original keys, catalog icons and uploaded images; nothing for null or unknown", () => {
    expect(iconMaskFor("react")).toMatch(/^url\("data:image\/svg\+xml,/);
    expect(iconMaskFor("postgresql")).toMatch(/^url\("data:image\/svg\+xml,/);
    expect(iconMaskFor(`img:${A}`)).toBe(`url("/media/${A}?s=thumb")`);
    expect(iconMaskFor(null)).toBeNull();
    expect(iconMaskFor("no-such-icon-zz")).toBeNull();
  });
});

describe("icon references in content", () => {
  it("collects hero, skill and social icons; flags names that exist nowhere", () => {
    const c = structuredClone(seed);
    c.skills.groups[0].skills[0].icon = "no-such-icon-zz";
    c.contact.socials[0].icon = `img:${A}`;
    expect(iconRefsIn(c)).toContain("no-such-icon-zz");
    expect(unknownIcons(c)).toEqual(["no-such-icon-zz"]);
  });
  it("uploaded icons count as referenced images (so cleanup keeps them and publish checks them)", () => {
    const c = structuredClone(seed);
    c.hero.tools[0].icon = `img:${A}`;
    expect(imageIdsIn(c).has(A)).toBe(true);
  });
});
