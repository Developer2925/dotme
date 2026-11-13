import { describe, expect, it } from "vitest";
import { hashTarget } from "./should-transition";

const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false };
const here = "https://site.dev/en#about";

describe("hashTarget", () => {
  it("returns the id for a same-page hash link", () => {
    expect(hashTarget(click, "#projects", here, null)).toBe("projects");
    expect(hashTarget(click, "/en#contact", here, null)).toBe("contact");
  });
  it("ignores links to other pages, other origins and plain links", () => {
    expect(hashTarget(click, "/ja#contact", here, null)).toBeNull();
    expect(hashTarget(click, "https://other.dev/en#x", here, null)).toBeNull();
    expect(hashTarget(click, "/en", here, null)).toBeNull();
    expect(hashTarget(click, "#", here, null)).toBeNull();
  });
  it("leaves modified clicks, new tabs and handled events alone", () => {
    expect(hashTarget({ ...click, metaKey: true }, "#x", here, null)).toBeNull();
    expect(hashTarget({ ...click, button: 1 }, "#x", here, null)).toBeNull();
    expect(hashTarget({ ...click, defaultPrevented: true }, "#x", here, null)).toBeNull();
    expect(hashTarget(click, "#x", here, "_blank")).toBeNull();
  });
  it("decodes the id", () => expect(hashTarget(click, "#a%20b", here, null)).toBe("a b"));
});
