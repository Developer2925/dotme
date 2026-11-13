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
    const { projectTech, isCovered } = await import("./skills");
    expect(projectTech.filter((t) => !isCovered(t))).toEqual([]);
  });
  it("levels are 0–100", async () => {
    const { skillGroups } = await import("./skills");
    for (const s of skillGroups.flatMap((g) => g.skills)) expect(s.level >= 0 && s.level <= 100, s.label).toBe(true);
  });
});

describe("no unbacked skills", () => {
  it("every listed skill is in a project stack or has recorded evidence", async () => {
    const { skillGroups, projectTech, EVIDENCE } = await import("./skills");
    const backed = (s: { label: string; match: string[] }) =>
      s.match.some((m) => projectTech.includes(m) || m in EVIDENCE) || s.label in EVIDENCE;
    expect(skillGroups.flatMap((g) => g.skills).filter((s) => !backed(s)).map((s) => s.label)).toEqual([]);
  });
});
