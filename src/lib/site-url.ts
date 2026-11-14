/** Absolute URLs (hreflang, Open Graph, sitemap) need the real origin: set SITE_URL where the site is deployed. */
export const siteUrl = () => process.env.SITE_URL ?? "http://localhost:3000";
