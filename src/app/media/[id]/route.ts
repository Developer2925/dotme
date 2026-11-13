import { isAdmin } from "@/lib/admin/require-admin";
import { getPublishedContent } from "@/lib/content/get-content";
import { imageIdsIn } from "@/lib/images/refs";
import { getImagesDb } from "@/lib/images/runtime";
import { readImage } from "@/lib/images/store";

export const runtime = "nodejs";

const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

/** Published images are public and immutable; draft-only images are visible to the owner and 404 for everyone else. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{24}$/.test(id)) return notFound();
  const published = imageIdsIn(await getPublishedContent()).has(id);
  // 404 (not 403) so unpublished ids can't be probed
  if (!published && !(await isAdmin())) return notFound();
  const db = getImagesDb();
  if (!db) return notFound();
  const variant = new URL(req.url).searchParams.get("s") === "thumb" ? "thumb" : "full";
  const data = await readImage(await db, id, variant);
  if (!data) return notFound();
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
      "Cache-Control": published ? "public, max-age=31536000, immutable" : "private, no-store",
    },
  });
}
