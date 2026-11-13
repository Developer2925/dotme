import type { IconKey } from "@/content/icon-keys";
import { ICONS } from "@/content/icons";
import type { Locale } from "@/i18n/config";
import { iconMask } from "@/lib/icon-mask";
import type { CustomField, Localized, SiteContent } from "./schema";

export type ResolvedField =
  | { id: string; label: string; kind: "text"; text: string }
  | { id: string; label: string; kind: "link"; href: string; text: string }
  | { id: string; label: string; kind: "list"; items: string[] };

export const pick = (l: Localized, locale: Locale) => l[locale] || l.en;
export const maskFor = (key: IconKey | null) => (key ? iconMask(ICONS[key]) : null);

export function resolveFields(fields: CustomField[], locale: Locale): ResolvedField[] {
  return fields.map((f): ResolvedField => {
    const label = pick(f.label, locale);
    const v = f.value;
    if (v.kind === "text") return { id: f.id, label, kind: "text", text: pick(v.text, locale) };
    if (v.kind === "link") return { id: f.id, label, kind: "link", href: v.href, text: pick(v.text, locale) || v.href };
    return { id: f.id, label, kind: "list", items: v.items.map((i) => pick(i, locale)).filter(Boolean) };
  });
}

export function resolveSkills(c: SiteContent, locale: Locale) {
  const stacks = c.projects.items.map((p) => p.stack);
  return c.skills.groups.map((g) => ({
    title: pick(g.title, locale),
    details: resolveFields(g.custom, locale),
    skills: g.skills.map((s) => ({
      label: s.label,
      mask: maskFor(s.icon),
      level: s.level,
      projects: stacks.filter((st) => st.some((x) => s.match.includes(x))).length,
      details: resolveFields(s.custom, locale),
    })),
  }));
}

export const resolveRoles = (c: SiteContent, locale: Locale) =>
  c.experience.items.map((r) => ({
    company: pick(r.company, locale),
    title: pick(r.title, locale),
    period: pick(r.period, locale),
    place: pick(r.place, locale),
    points: r.points.map((p) => pick(p, locale)),
    details: resolveFields(r.custom, locale),
  }));

export const resolveSteps = (c: SiteContent, locale: Locale) =>
  c.education.items.map((s) => ({
    school: pick(s.school, locale),
    degree: pick(s.degree, locale),
    period: s.period,
    note: pick(s.note, locale),
    details: resolveFields(s.custom, locale),
  }));

export const resolveChips = (c: SiteContent) => c.hero.tools.map((t) => ({ label: t.label, mask: iconMask(ICONS[t.icon]) }));

export const resolveSocials = (c: SiteContent) =>
  c.contact.socials.map((s) => ({ id: s.id, label: s.label, handle: s.handle, href: s.href, mask: maskFor(s.icon) }));
