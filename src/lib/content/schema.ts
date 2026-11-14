import { z } from "zod";
import en from "@/i18n/dictionaries/en";
import ja from "@/i18n/dictionaries/ja";

const text = (max: number) => z.string().trim().max(max);
/** EN required, JA optional (the site falls back to EN). */
export const localized = (max: number) => z.strictObject({ en: text(max).min(1), ja: text(max) });
const id = z.string().regex(/^[A-Za-z0-9_-]{6,32}$/);

const hasScheme = (schemes: string[]) => (u: string) => {
  try {
    return schemes.includes(new URL(u).protocol);
  } catch {
    return false;
  }
};
const httpsUrl = z.string().max(300).refine(hasScheme(["https:"]), "https:// link required");
const linkHref = z.string().max(300).refine(hasScheme(["https:", "mailto:"]), "https:// or mailto: link required");
/**
 * An icon: one of the original keys or any catalog icon name (lowercase, digits, dashes; the server checks the name
 * exists before saving), or `img:<id>` for an uploaded icon. Never a URL or markup.
 */
// optional "color:" = draw the icon in its own colours instead of the text colour
export const ICON_REF = /^(?:color:)?(?:img:[0-9a-f]{24}|[a-z0-9][a-z0-9-]{0,62})$/;
const iconKey = z.string().regex(ICON_REF);

export const customValue = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("text"), text: localized(600) }),
  z.strictObject({ kind: z.literal("link"), href: linkHref, text: localized(120) }),
  z.strictObject({ kind: z.literal("list"), items: z.array(localized(200)).max(20) }),
]);
export const customField = z.strictObject({ id, label: localized(60), value: customValue });
const custom = z.array(customField).max(12);

export const imageRef = z.strictObject({
  id: z.string().regex(/^[0-9a-f]{24}$/),
  w: z.number().int().min(1).max(1600),
  h: z.number().int().min(1).max(1600),
  alt: z.strictObject({ en: text(140), ja: text(140) }), // empty alt falls back to the project title
});

const project = z.strictObject({
  slug: z.string().regex(/^[a-z0-9-]{2,48}$/),
  title: text(80).min(1),
  lines: z.tuple([text(24).min(1), text(24).min(1)]),
  kind: z.enum(["professional", "personal"]),
  year: z.string().regex(/^\d{4}$/),
  summary: localized(200),
  description: localized(2000),
  stack: z.array(text(40).min(1)).max(20),
  // defaults: content saved before images existed must keep parsing
  cover: imageRef.nullable().default(null),
  gallery: z.array(imageRef).max(8).default([]),
  custom,
});
const skill = z.strictObject({
  id,
  label: text(40).min(1),
  icon: iconKey.nullable(),
  level: z.number().int().min(0).max(100),
  match: z.array(text(40).min(1)).min(1).max(10),
  custom,
});
const role = z.strictObject({
  id,
  company: localized(120),
  title: localized(120),
  period: localized(60),
  place: localized(80),
  points: z.array(localized(400)).max(10),
  custom,
});
const step = z.strictObject({ id, school: localized(160), degree: localized(160), period: text(40).min(1), note: localized(400), custom });

export const draftContent = z.strictObject({
  hero: z.strictObject({
    /** Welcome screen shown while the page loads. Defaulted so content saved before it existed still parses. */
    welcome: localized(120).default({ en: en.loader.welcome, ja: ja.loader.welcome }),
    eyebrow: localized(120),
    greeting: localized(80),
    role: localized(300),
    tools: z.array(z.strictObject({ id, label: text(40).min(1), icon: iconKey })).max(12),
    custom,
  }),
  about: z.strictObject({
    lead: localized(200),
    body: localized(1200),
    based: localized(80),
    languages: localized(160),
    degree: localized(160),
    focus: localized(160),
    custom,
  }),
  projects: z.strictObject({ items: z.array(project).max(30), custom }),
  skills: z.strictObject({
    groups: z.array(z.strictObject({ id, title: localized(60), skills: z.array(skill).max(30), custom })).max(8),
    evidence: z.array(z.strictObject({ name: text(60).min(1), source: text(160).min(1) })).max(40),
    custom,
  }),
  experience: z.strictObject({ items: z.array(role).max(20), custom }),
  education: z.strictObject({ items: z.array(step).max(20), custom }),
  contact: z.strictObject({
    email: z.email().max(120),
    socials: z
      .array(z.strictObject({ id, label: text(30).min(1), handle: text(60).min(1), href: httpsUrl, icon: iconKey.nullable() }))
      .max(8),
    custom,
  }),
});

export type SiteContent = z.output<typeof draftContent>;
export type CustomField = z.output<typeof customField>;
export type ImageRef = z.output<typeof imageRef>;
export type Localized = { en: string; ja: string };

/** Skills with no project stack match and no evidence entry (owner rule: no invented skills). */
export function unbackedSkills(c: SiteContent): string[] {
  const tech = new Set(c.projects.items.flatMap((p) => p.stack));
  const evidence = new Set(c.skills.evidence.map((e) => e.name));
  return c.skills.groups
    .flatMap((g) => g.skills)
    .filter((s) => !evidence.has(s.label) && !s.match.some((m) => tech.has(m) || evidence.has(m)))
    .map((s) => s.label);
}

const dupes = (xs: string[]) => [...new Set(xs.filter((x, i) => xs.indexOf(x) !== i))];

function allIds(c: SiteContent): string[] {
  const ids = (f: CustomField[]) => f.map((x) => x.id);
  return [
    ...c.hero.tools.map((t) => t.id),
    ...c.skills.groups.flatMap((g) => [g.id, ...ids(g.custom), ...g.skills.flatMap((s) => [s.id, ...ids(s.custom)])]),
    ...c.experience.items.flatMap((r) => [r.id, ...ids(r.custom)]),
    ...c.education.items.flatMap((s) => [s.id, ...ids(s.custom)]),
    ...c.projects.items.flatMap((p) => ids(p.custom)),
    ...c.contact.socials.map((s) => s.id),
    ...[c.hero, c.about, c.projects, c.skills, c.experience, c.education, c.contact].flatMap((s) => ids(s.custom)),
  ];
}

/** Stricter checks that only gate Publish, so a half-finished draft can still be saved. */
export const publishableContent = draftContent.superRefine((c, ctx) => {
  for (const s of dupes(c.projects.items.map((p) => p.slug))) ctx.addIssue({ code: "custom", path: ["projects"], message: `Duplicate slug: ${s}` });
  for (const i of dupes(allIds(c))) ctx.addIssue({ code: "custom", path: [], message: `Duplicate id: ${i}` });
  for (const p of c.projects.items) {
    const ids = [p.cover?.id, ...p.gallery.map((g) => g.id)].filter((x): x is string => !!x);
    for (const d of dupes(ids)) ctx.addIssue({ code: "custom", path: ["projects"], message: `${p.title}: image ${d} used twice` });
  }
  for (const s of unbackedSkills(c))
    ctx.addIssue({ code: "custom", path: ["skills"], message: `Skill "${s}" has no project or evidence entry` });
});
