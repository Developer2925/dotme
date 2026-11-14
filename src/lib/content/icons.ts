import { iconSvg } from "@/content/icon-catalog";
import type { IconKey } from "@/content/icon-keys";
import { ICONS } from "@/content/icons";
import { iconRefsIn } from "@/lib/images/refs";
import { iconMask } from "@/lib/icon-mask";
import type { SiteContent } from "./schema";

export { iconRefsIn };

const IMG = /^img:([0-9a-f]{24})$/;

/**
 * Server-only. CSS mask for an icon value: the original keys from their bundled SVGs, any other name from the catalog,
 * `img:<id>` from the uploaded image (its transparent areas shape the icon). Null when there is no icon or it is unknown.
 */
export function iconMaskFor(ref: string | null): string | null {
  if (!ref) return null;
  const img = IMG.exec(ref);
  if (img) return `url("/media/${img[1]}?s=thumb")`;
  if (ref in ICONS) return iconMask(ICONS[ref as IconKey]);
  const svg = iconSvg(ref);
  return svg ? `url("data:image/svg+xml,${encodeURIComponent(svg)}")` : null;
}

/** Icon names in the content that are neither an original key, a catalog icon nor an uploaded image. */
export const unknownIcons = (c: SiteContent) => [...new Set(iconRefsIn(c).filter((r) => !IMG.test(r) && !(r in ICONS) && !iconSvg(r)))];
