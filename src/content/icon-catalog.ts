import { closeSync, openSync, readFileSync, readSync, readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * Server-only: the 7,600+ brand icons shipped in @thesvg/icons (a dependency of `thesvg`), read as plain text.
 * Nothing from the package is executed: each generated file carries its title in a header comment and its SVGs as
 * template literals, which are extracted with fixed patterns. Bundling every icon module would add thousands of
 * modules to the server build, so the files are read from node_modules at run time instead.
 */
const DIR = () => join(process.cwd(), "node_modules", "@thesvg", "icons", "dist");
export const ICON_SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/;

export type CatalogIcon = { slug: string; title: string };
let index: CatalogIcon[] | null = null;

/** Every icon's slug and title. Built once from the first bytes of each file (the header comment), then cached. */
export function catalog(): CatalogIcon[] {
  if (index) return index;
  const dir = DIR();
  const head = Buffer.alloc(160);
  index = readdirSync(dir)
    .filter((f) => f.endsWith(".cjs") && f !== "index.cjs" && f !== "types.cjs") // package helpers, not icons
    .map((f) => {
      const slug = f.slice(0, -4);
      const fd = openSync(join(dir, f), "r");
      const n = readSync(fd, head, 0, head.length, 0);
      closeSync(fd);
      const title = /@thesvg\/icons -(.+)\n/.exec(head.toString("utf8", 0, n))?.[1]?.trim() ?? slug;
      return { slug, title };
    })
    .filter((i) => ICON_SLUG.test(i.slug));
  return index;
}

const svgCache = new Map<string, string | null>();

/** The icon's SVG (single-colour variant first, or full colour when `color`), or null for an unknown or malformed name. */
export function iconSvg(slug: string, color = false): string | null {
  if (!ICON_SLUG.test(slug)) return null;
  const key = color ? `color:${slug}` : slug;
  if (svgCache.has(key)) return svgCache.get(key)!;
  let svg: string | null = null;
  try {
    const src = readFileSync(join(DIR(), `${slug}.cjs`), "utf8");
    // some files start the SVG with an XML declaration, comment or doctype: skip those, keep only <svg>…</svg>
    const lead = String.raw`(?:\s|<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE[^>]*>)*`;
    const pick = (variant: string) => new RegExp(`"${variant}": \`${lead}(<svg[\\s\\S]*?</svg>)\``).exec(src)?.[1] ?? null;
    svg = color ? (pick("color") ?? pick("default") ?? pick("mono")) : (pick("mono") ?? pick("default"));
  } catch {
    svg = null;
  }
  svgCache.set(key, svg);
  return svg;
}

/** Case-insensitive search over slug and title: exact matches, then prefixes, then substrings. */
export function searchCatalog(query: string, limit = 40): CatalogIcon[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const rank = (i: CatalogIcon) => {
    const s = i.slug, t = i.title.toLowerCase();
    if (s === q || t === q) return 0;
    if (s.startsWith(q) || t.startsWith(q)) return 1;
    return s.includes(q) || t.includes(q) ? 2 : -1;
  };
  return catalog()
    .map((i) => [rank(i), i] as const)
    .filter(([r]) => r >= 0)
    .sort((a, b) => a[0] - b[0] || a[1].title.length - b[1].title.length || a[1].slug.length - b[1].slug.length)
    .slice(0, limit)
    .map(([, i]) => i);
}
