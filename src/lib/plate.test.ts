import { describe, expect, it } from "vitest";
import { plate } from "./plate";

describe("plate", () => {
  const uri = plate("CYGNEX", "#F26A4B");
  const svg = decodeURIComponent(uri.replace("data:image/svg+xml,", ""));
  it("is an svg data uri", () => expect(uri.startsWith("data:image/svg+xml,")).toBe(true));
  it("uses up to two initials", () => expect(svg).toContain(">CY<"));
  it("uses the accent", () => expect(svg).toContain("#F26A4B"));
  it("escapes markup in names", () => {
    const s = decodeURIComponent(plate("<a&b>", "#000000").replace("data:image/svg+xml,", ""));
    expect(s).not.toContain("<a&");
    expect(s).toContain("&lt;A");
  });
  it("rejects non-colour accents", () => expect(() => plate("x", "red;}<script>")).toThrow());
});
