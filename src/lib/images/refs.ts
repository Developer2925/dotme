import type { SiteContent } from "@/lib/content/schema";

/** Icons in the content: hero tools, skills, socials. */
export const iconRefsIn = (c: SiteContent) => [
  ...c.hero.tools.map((t) => t.icon),
  ...c.skills.groups.flatMap((g) => g.skills.map((s) => s.icon)),
  ...c.contact.socials.map((s) => s.icon),
].filter((i): i is string => !!i);

/** Every image id the content references: covers, galleries and uploaded icons (`img:<id>`, `color:img:<id>`). */
export const imageIdsIn = (c: SiteContent) =>
  new Set([
    ...c.projects.items.flatMap((p) => [...(p.cover ? [p.cover.id] : []), ...p.gallery.map((g) => g.id)]),
    ...iconRefsIn(c).flatMap((r) => {
      const base = r.replace(/^color:/, "");
      return base.startsWith("img:") ? [base.slice(4)] : [];
    }),
  ]);

/** Stored images nobody references, uploaded longer ago than `graceMs` (an upload in progress is never collected). */
export const orphanIds = (stored: { id: string; uploadedAt: Date }[], referenced: Set<string>, now: Date, graceMs: number) =>
  stored.filter((s) => !referenced.has(s.id) && now.getTime() - s.uploadedAt.getTime() > graceMs).map((s) => s.id);
