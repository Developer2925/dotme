import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|css)$/.test(p) ? [p] : [];
  });

describe("public bundle", () => {
  it("never imports HeroUI", () => {
    const files = [...walk("src/components"), ...walk("src/app/[locale]"), "src/app/globals.css"];
    expect(files.filter((f) => readFileSync(f, "utf8").includes("@heroui/"))).toEqual([]);
  });
});
