import { describe, expect, it } from "vitest";
import { pickPose } from "./pose";

// avatar centre at (0,0), dead zone 50px; screen y grows downward
const at = (x: number, y: number) => pickPose(x, y, 50);

describe("pickPose", () => {
  it("centre inside dead zone", () => expect(at(10, -20)).toBe("c"));
  it("right → e", () => expect(at(300, 0)).toBe("e"));
  it("left → w", () => expect(at(-300, 0)).toBe("w"));
  it("above → n", () => expect(at(0, -300)).toBe("n"));
  it("below → s", () => expect(at(0, 300)).toBe("s"));
  it("upper right → ne", () => expect(at(200, -200)).toBe("ne"));
  it("upper left → nw", () => expect(at(-200, -200)).toBe("nw"));
  it("lower left → sw", () => expect(at(-200, 200)).toBe("sw"));
  it("lower right → se", () => expect(at(200, 200)).toBe("se"));
  it("sector edge 22° above horizontal stays e", () => expect(at(100, -40)).toBe("e"));
  it("sector edge 23° above horizontal becomes ne", () => expect(at(100, -43)).toBe("ne"));
});
