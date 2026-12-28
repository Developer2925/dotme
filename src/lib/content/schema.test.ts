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

describe("project images", () => {
  const ref = (id: string) => ({ id, w: 1600, h: 1000, alt: { en: "Dashboard", ja: "" } });
  it("old content without cover/gallery still parses (defaults)", () => {
    const old = structuredClone(seed) as unknown as { projects: { items: Record<string, unknown>[] } };
    for (const p of old.projects.items) {
      delete p.cover;
      delete p.gallery;
    }
    const r = publishableContent.safeParse(old);
    expect(r.success).toBe(true);
    expect(r.data!.projects.items[0].cover).toBeNull();
    expect(r.data!.projects.items[0].gallery).toEqual([]);
  });
  it("accepts a cover and up to 8 gallery images; rejects bad ids and a 9th", () => {
    const c = clone();
    c.projects.items[0].cover = ref("a".repeat(24));
    c.projects.items[0].gallery = Array.from({ length: 8 }, (_, i) => ref(i.toString(16).repeat(24)));
    expect(draftContent.safeParse(c).success).toBe(true);
    c.projects.items[0].gallery.push(ref("9".repeat(24)));
    expect(draftContent.safeParse(c).success).toBe(false);
    const d = clone();
    d.projects.items[0].cover = ref("../etc/passwd");
    expect(draftContent.safeParse(d).success).toBe(false);
  });
  it("the same image twice in one project blocks publish", () => {
    const c = clone();
    c.projects.items[0].cover = ref("b".repeat(24));
    c.projects.items[0].gallery = [ref("b".repeat(24))];
    expect(draftContent.safeParse(c).success).toBe(true);
    expect(publishableContent.safeParse(c).success).toBe(false);
  });
});

describe("hero.welcome", () => {
  it("content saved before the welcome screen existed still parses, with the default text", () => {
    const { welcome, ...hero } = seed.hero;
    void welcome;
    const r = draftContent.safeParse({ ...seed, hero });
    expect(r.success && r.data.hero.welcome.en).toBe("ようこそ");
  });
  it("EN is required and capped like other short fields", () => {
    expect(draftContent.safeParse({ ...seed, hero: { ...seed.hero, welcome: { en: "", ja: "" } } }).success).toBe(false);
    expect(draftContent.safeParse({ ...seed, hero: { ...seed.hero, welcome: { en: "x".repeat(121), ja: "" } } }).success).toBe(false);
  });
});

describe("icon values", () => {
  const withSkillIcon = (icon: string | null) => {
    const c = clone();
    c.skills.groups[0].skills[0].icon = icon;
    return draftContent.safeParse(c).success;
  };
  it("accepts the original keys, any catalog-style name and an uploaded image", () => {
    expect(withSkillIcon("react")).toBe(true);
    expect(withSkillIcon("postgresql")).toBe(true);
    expect(withSkillIcon("img:" + "a".repeat(24))).toBe(true);
    expect(withSkillIcon(null)).toBe(true);
  });
  it("refuses anything that is not a plain name or an image reference", () => {
    for (const bad of ["../x", "Postgres", "img:xyz", "a b", "", "x".repeat(70), "javascript:alert(1)"]) expect(withSkillIcon(bad)).toBe(false);
  });
});

describe("hero extras (meta, now building)", () => {
  it("content saved before they existed still parses, with the defaults", () => {
    const { meta, now, ...hero } = seed.hero;
    void [meta, now];
    const r = draftContent.safeParse({ ...seed, hero });
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.hero.meta.map((m) => m.en)).toEqual(["名古屋", "English · 日本語", "Open to conversations"]);
    expect(r.data.hero.now.slug).toBe("sakura-ims");
  });
  it("the now-building link must point at an existing project to publish; empty hides it", () => {
    const c = clone();
    c.hero.now.slug = "no-such-project";
    expect(draftContent.safeParse(c).success).toBe(true);
    expect(publishableContent.safeParse(c).success).toBe(false);
    c.hero.now.slug = "";
    expect(publishableContent.safeParse(c).success).toBe(true);
  });
  it("refuses a slug that is not a slug", () => {
    const c = clone();
    c.hero.now.slug = "https://evil.example";
    expect(draftContent.safeParse(c).success).toBe(false);
  });
});

describe("hero.session (retired)", () => {
  it("content saved with the session card still parses and publishes, and the card is dropped", () => {
    const session = { prompt: "x", steps: [{ id: "step-read", verb: "read", detail: "a.ts" }] };
    const c = { ...clone(), hero: { ...clone().hero, session } };
    const r = publishableContent.safeParse(c);
    expect(r.success).toBe(true);
    expect(JSON.parse(JSON.stringify(r.success && r.data.hero)).session).toBeUndefined();
  });
});

describe("hero.tools label (retired)", () => {
  it("chips saved with a label still parse and publish, and the label is dropped", () => {
    const tools = [{ id: "tool01", label: "GitHub", icon: "github" }];
    const c = { ...clone(), hero: { ...clone().hero, tools } };
    const r = publishableContent.safeParse(c);
    expect(r.success).toBe(true);
    expect(JSON.parse(JSON.stringify(r.success && r.data.hero.tools))).toEqual([{ id: "tool01", icon: "github" }]);
  });
});

describe("hero.eyebrow (retired)", () => {
  it("content saved with an eyebrow still parses and publishes, and the eyebrow is dropped", () => {
    const c = { ...clone(), hero: { ...clone().hero, eyebrow: { en: "Old label", ja: "" } } };
    const r = publishableContent.safeParse(c);
    expect(r.success).toBe(true);
    expect(r.success && "eyebrow" in r.data.hero && r.data.hero.eyebrow !== undefined).toBe(false);
    expect(JSON.parse(JSON.stringify(r.success && r.data.hero)).eyebrow).toBeUndefined();
  });
});

describe("about.loop (how I work)", () => {
  it("content saved before it existed still parses, with the four default steps", () => {
    const { loop, ...about } = seed.about;
    void loop;
    const r = publishableContent.safeParse({ ...seed, about });
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.about.loop.map((s) => s.title.en)).toEqual(["Brief", "Build", "Review", "Ship"]);
  });
  it("caps the steps at four and refuses ids shared with other items", () => {
    const c = clone();
    c.about.loop = [...c.about.loop, { ...c.about.loop[0], id: "loop-extra" }];
    expect(draftContent.safeParse(c).success).toBe(false);
    const d = clone();
    d.about.loop[1].id = d.about.loop[0].id;
    expect(publishableContent.safeParse(d).success).toBe(false);
  });
});
