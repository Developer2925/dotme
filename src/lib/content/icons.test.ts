import { describe, expect, it } from "vitest";
import { seed } from "@/content/seed";
import { imageIdsIn } from "@/lib/images/refs";
import { ICON_REF } from "./schema";
import { iconFor, iconRefsIn, unknownIcons } from "./icons";

const A = "a".repeat(24);
const SVG = /^url\("data:image\/svg\+xml,/;

describe("iconFor", () => {
  it("draws original keys, catalog icons and uploaded images in the text colour; nothing for null or unknown", () => {
    expect(iconFor("react")).toMatchObject({ color: false, url: expect.stringMatching(SVG) });
    expect(iconFor("postgresql")).toMatchObject({ color: false, url: expect.stringMatching(SVG) });
    expect(iconFor(`img:${A}`)).toEqual({ color: false, url: `url("/media/${A}?s=thumb")` });
    expect(iconFor(null)).toBeNull();
    expect(iconFor("no-such-icon-zz")).toBeNull();
  });
  it("color: draws the full-colour variant of the same icon", () => {
    for (const name of ["react", "postgresql"]) {
      const c = iconFor(`color:${name}`);
      expect(c).toMatchObject({ color: true, url: expect.stringMatching(SVG) });
      expect(c!.url).not.toBe(iconFor(name)!.url);
    }
    expect(iconFor(`color:img:${A}`)).toEqual({ color: true, url: `url("/media/${A}?s=thumb")` });
    expect(iconFor("color:no-such-icon-zz")).toBeNull();
    for (const proto of ["constructor", "tostring", "color:constructor"]) expect(iconFor(proto), proto).toBeNull();
  });
  it("the stored value format accepts the color: prefix once, and nothing else new", () => {
    for (const ok of ["react", `img:${A}`, "color:react", `color:img:${A}`]) expect(ICON_REF.test(ok), ok).toBe(true);
    for (const bad of ["color:", "color:color:react", "colour:react", "color:img:xyz", "COLOR:react"]) expect(ICON_REF.test(bad), bad).toBe(false);
  });
});

describe("icon references in content", () => {
  it("collects hero, skill and social icons; flags names that exist nowhere", () => {
    const c = structuredClone(seed);
    c.skills.groups[0].skills[0].icon = "no-such-icon-zz";
    c.skills.groups[0].skills[1].icon = "color:no-such-icon-yy";
    c.contact.socials[0].icon = `img:${A}`;
    c.contact.socials[1].icon = "color:postgresql";
    expect(iconRefsIn(c)).toContain("no-such-icon-zz");
    expect(unknownIcons(c)).toEqual(["no-such-icon-zz", "color:no-such-icon-yy"]);
  });
  it("uploaded icons, plain or colour, count as referenced images (so cleanup keeps them and publish checks them)", () => {
    const c = structuredClone(seed);
    const B = "b".repeat(24);
    c.hero.tools[0].icon = `img:${A}`;
    c.hero.tools[1].icon = `color:img:${B}`;
    expect(imageIdsIn(c).has(A)).toBe(true);
    expect(imageIdsIn(c).has(B)).toBe(true);
  });
});
