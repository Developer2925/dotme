import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { getPublishedContent } from "@/lib/content/get-content";
import { siteUrl } from "@/lib/site-url";

/** Home and every published project, per locale. Rebuilt when a publish revalidates the content tag. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const paths = ["", ...(await getPublishedContent()).projects.items.map((p) => `/projects/${p.slug}`)];
  return paths.flatMap((path) => {
    const languages = Object.fromEntries(locales.map((l) => [l, `${base}/${l}${path}`]));
    return locales.map((l) => ({ url: `${base}/${l}${path}`, alternates: { languages } }));
  });
}
