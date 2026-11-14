"use server";

import { searchCatalog } from "@/content/icon-catalog";
import { requireAdmin } from "@/lib/admin/require-admin";
import { iconFor, type Glyph } from "@/lib/content/icons";
import { ICON_REF } from "@/lib/content/schema";

export type IconHit = { ref: string; title: string; mono: Glyph; color: Glyph };

/** Live search over the installed icon catalog, for the editor's icon field. Owner only; plain text queries only. */
export async function searchIcons(query: unknown): Promise<IconHit[]> {
  await requireAdmin();
  if (typeof query !== "string" || query.length > 40) return [];
  return searchCatalog(query, 30).flatMap((i) => {
    const mono = iconFor(i.slug), color = iconFor(`color:${i.slug}`);
    return mono && color ? [{ ref: i.slug, title: i.title, mono, color }] : [];
  });
}

/** Preview of the icon currently set on a field (original key, catalog name or uploaded image, plain or colour). */
export async function iconPreview(ref: unknown): Promise<Glyph | null> {
  await requireAdmin();
  return typeof ref === "string" && ICON_REF.test(ref) ? iconFor(ref) : null;
}
