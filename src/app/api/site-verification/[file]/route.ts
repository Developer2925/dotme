/**
 * Google Search Console "HTML file" verification. `next.config.ts` rewrites `/google<code>.html` here; the file name
 * Search Console gives is set as GOOGLE_SITE_VERIFICATION_FILE. Only that exact name is served; anything else is 404.
 * A file at the site root, not a meta tag, because `/` itself is a redirect to `/en`.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const expected = process.env.GOOGLE_SITE_VERIFICATION_FILE?.trim();
  if (!expected || file !== expected) return new Response("Not found", { status: 404 });
  return new Response(`google-site-verification: ${expected}`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
