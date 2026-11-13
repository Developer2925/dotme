import { describe, expect, it } from "vitest";
import { shouldTransition } from "./should-transition";

const click = (o: Partial<{ button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; defaultPrevented: boolean }> = {}) => ({
  button: 0,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  defaultPrevented: false,
  ...o,
});
const here = "http://localhost:3000/en";

describe("shouldTransition", () => {
  it("plain left click to another page", () => expect(shouldTransition(click(), "/en/projects/cygnex", here, null)).toBe(true));
  it("not with modifier keys (new tab / window)", () => {
    for (const k of ["metaKey", "ctrlKey", "shiftKey", "altKey"] as const) expect(shouldTransition(click({ [k]: true }), "/en/x", here, null)).toBe(false);
  });
  it("not for middle click", () => expect(shouldTransition(click({ button: 1 }), "/en/x", here, null)).toBe(false));
  it("not when already handled", () => expect(shouldTransition(click({ defaultPrevented: true }), "/en/x", here, null)).toBe(false));
  it("not for other origins", () => expect(shouldTransition(click(), "https://github.com/x", here, null)).toBe(false));
  it("not for same page or hash-only links", () => {
    expect(shouldTransition(click(), "/en", here, null)).toBe(false);
    expect(shouldTransition(click(), "/en#projects", here, null)).toBe(false);
  });
  it("not when the link targets another window", () => expect(shouldTransition(click(), "/en/x", here, "_blank")).toBe(false));
});
