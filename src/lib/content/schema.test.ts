import { describe, expect, it } from "vitest";
import { seed } from "@/content/seed";
import { draftContent, publishableContent, unbackedSkills } from "./schema";

const clone = () => structuredClone(seed);
const link = (href: string) => [{ id: "field-001", label: { en: "x", ja: "" }, value: { kind: "link" as const, href, text: { en: "x", ja: "" } } }];

describe("content schema", () => {
  it("seed is publishable", () => {
    const r = publishableContent.safeParse(seed);
    expect(r.success, JSON.stringify(r.error?.issues.slice(0, 3))).toBe(true);
  });
  it("rejects unknown keys", () => {
    expect(draftContent.safeParse({ ...clone(), extra: 1 }).success).toBe(false);
  });
  it("rejects javascript:, http: and data: links in custom fields", () => {
    for (const href of ["javascript:alert(1)", "http://example.com", "data:text/html,x", "JAVASCRIPT:alert(1)"]) {
      const c = clone();
      c.about.custom = link(href);
      expect(draftContent.safeParse(c).success, href).toBe(false);
    }
  });
  it("accepts https and mailto links", () => {
    for (const href of ["https://example.com/a", "mailto:a@b.co"]) {
      const c = clone();
      c.about.custom = link(href);
      expect(draftContent.safeParse(c).success, href).toBe(true);
    }
  });
  it("caps custom fields at 12 and labels at 60 chars", () => {
    const c = clone();
    const f = (i: number) => ({ id: `field-${100 + i}`, label: { en: "x", ja: "" }, value: { kind: "text" as const, text: { en: "y", ja: "" } } });
    c.about.custom = Array.from({ length: 13 }, (_, i) => f(i));
    expect(draftContent.safeParse(c).success).toBe(false);
    c.about.custom = [{ ...f(0), label: { en: "x".repeat(61), ja: "" } }];
    expect(draftContent.safeParse(c).success).toBe(false);
  });
  it("social links must be https", () => {
    const c = clone();
    c.contact.socials[0].href = "http://github.com/x";
    expect(draftContent.safeParse(c).success).toBe(false);
  });
  it("empty JA is allowed, empty EN is not", () => {
    const c = clone();
    c.hero.role = { en: "Role", ja: "" };
    expect(draftContent.safeParse(c).success).toBe(true);
    c.hero.role = { en: "", ja: "役割" };
    expect(draftContent.safeParse(c).success).toBe(false);
  });
  it("duplicate project slugs block publish but not draft", () => {
    const c = clone();
    c.projects.items[1].slug = c.projects.items[0].slug;
    expect(draftContent.safeParse(c).success).toBe(true);
    expect(publishableContent.safeParse(c).success).toBe(false);
  });
  it("an unbacked skill blocks publish", () => {
    const c = clone();
    c.skills.groups[0].skills.push({ id: "skill-999", label: "Python", icon: null, level: 50, match: ["Python"], custom: [] });
    expect(unbackedSkills(c)).toEqual(["Python"]);
    expect(publishableContent.safeParse(c).success).toBe(false);
  });
  it("an evidence entry backs a skill", () => {
    const c = clone();
    c.skills.groups[0].skills.push({ id: "skill-999", label: "Python", icon: null, level: 50, match: ["Python"], custom: [] });
    c.skills.evidence.push({ name: "Python", source: "test" });
    expect(unbackedSkills(c)).toEqual([]);
  });
});
