import { describe, expect, it } from "vitest";
import { education } from "./education";
import { experience } from "./experience";
import { projects } from "./projects";

function localized(obj: unknown, path = ""): [string, unknown][] {
  if (obj && typeof obj === "object" && "en" in obj && "ja" in obj) {
    const o = obj as Record<string, unknown>;
    return [[`${path}.en`, o.en], [`${path}.ja`, o.ja]];
  }
  if (obj && typeof obj === "object") {
    return Object.entries(obj).flatMap(([k, v]) => localized(v, `${path}.${k}`));
  }
  return [];
}

describe("content", () => {
  it("every localized field has non-empty en and ja", () => {
    const fields = localized({ projects, experience, education });
    expect(fields.length).toBeGreaterThan(50);
    for (const [path, v] of fields) expect(typeof v === "string" && v.trim().length > 0, path).toBe(true);
  });
  it("project slugs are unique and url-safe", () => {
    const slugs = projects.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
  });
  it("has both project kinds", () => {
    expect(projects.some((p) => p.kind === "professional")).toBe(true);
    expect(projects.some((p) => p.kind === "personal")).toBe(true);
  });
});

describe("skills", () => {
  it("every technology used in a project is listed as a skill", async () => {
    const { seed } = await import("./seed");
    const { NOT_TECH } = await import("./skills");
    const listed = new Set(seed.skills.groups.flatMap((g) => g.skills.flatMap((s) => s.match)));
    const tech = [...new Set(seed.projects.items.flatMap((p) => p.stack))].filter((t) => !NOT_TECH.has(t));
    expect(tech.filter((t) => !listed.has(t))).toEqual([]);
  });
  it("no unbacked skills in the seed", async () => {
    const { seed } = await import("./seed");
    const { unbackedSkills } = await import("@/lib/content/schema");
    expect(unbackedSkills(seed)).toEqual([]);
  });
});
