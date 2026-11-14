"use server";

import { searchCatalog } from "@/content/icon-catalog";
import { requireAdmin } from "@/lib/admin/require-admin";
import { iconMaskFor } from "@/lib/content/icons";
import { ICON_REF } from "@/lib/content/schema";

export type IconHit = { ref: string; title: string; mask: string };

/** Live search over the installed icon catalog, for the editor's icon field. Owner only; plain text queries only. */
export async function searchIcons(query: unknown): Promise<IconHit[]> {
  await requireAdmin();
  if (typeof query !== "string" || query.length > 40) return [];
  return searchCatalog(query, 30).flatMap((i) => {
    const mask = iconMaskFor(i.slug);
    return mask ? [{ ref: i.slug, title: i.title, mask }] : [];
  });
}

/** Preview of the icon currently set on a field (original key, catalog name or uploaded image). */
export async function iconPreview(ref: unknown): Promise<string | null> {
  await requireAdmin();
  return typeof ref === "string" && ICON_REF.test(ref) ? iconMaskFor(ref) : null;
}
