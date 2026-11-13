import type { SiteContent } from "@/lib/content/schema";

/** Every image id the content references (covers and galleries). */
export const imageIdsIn = (c: SiteContent) =>
  new Set(c.projects.items.flatMap((p) => [...(p.cover ? [p.cover.id] : []), ...p.gallery.map((g) => g.id)]));

/** Stored images nobody references, uploaded longer ago than `graceMs` (an upload in progress is never collected). */
export const orphanIds = (stored: { id: string; uploadedAt: Date }[], referenced: Set<string>, now: Date, graceMs: number) =>
  stored.filter((s) => !referenced.has(s.id) && now.getTime() - s.uploadedAt.getTime() > graceMs).map((s) => s.id);
