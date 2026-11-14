import { iconSvg } from "@/content/icon-catalog";
import type { IconKey } from "@/content/icon-keys";
import { ICONS } from "@/content/icons";
import { iconRefsIn } from "@/lib/images/refs";
import type { SiteContent } from "./schema";

export { iconRefsIn };

/** A drawable icon: a CSS image `url(...)`, used as a mask in the text colour, or as a plain image when `color`. */
export type Glyph = { url: string; color: boolean };

const IMG = /^img:([0-9a-f]{24})$/;
const svgUrl = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

/**
 * Server-only. Icon value → glyph: the original keys from their bundled SVGs, any other name from the catalog,
 * `img:<id>` from the uploaded image. A `color:` prefix keeps the icon's own colours. Null when there is no icon or
 * it is unknown.
 */
export function iconFor(ref: string | null): Glyph | null {
  if (!ref) return null;
  const color = ref.startsWith("color:");
  const base = color ? ref.slice(6) : ref;
  const img = IMG.exec(base);
  if (img) return { color, url: `url("/media/${img[1]}?s=thumb")` };
  const key = Object.hasOwn(ICONS, base) ? ICONS[base as IconKey] : null; // not "constructor" etc. from the prototype
  const svg = key ? (color ? key.svg : (key.variants.mono ?? key.svg)) : iconSvg(base, color);
  return svg ? { color, url: svgUrl(svg) } : null;
}

/** Icon values in the content that draw nothing: neither an original key, a catalog icon nor an uploaded image. */
export const unknownIcons = (c: SiteContent) => [...new Set(iconRefsIn(c).filter((r) => !iconFor(r)))];
