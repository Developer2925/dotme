import { requireAdmin } from "@/lib/admin/require-admin";
import { ImageError, LIMITS, processImage } from "@/lib/images/process";
import { getImagesDb } from "@/lib/images/runtime";
import { saveImage } from "@/lib/images/store";

export const runtime = "nodejs"; // sharp and the MongoDB driver need Node
export const dynamic = "force-dynamic";

const MAX = LIMITS.bytes + 64 * 1024; // file + multipart framing
const reply = (status: number, body: Record<string, unknown>) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Route handlers get no built-in CSRF check: require a browser Origin matching this host. */
function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  try {
    return !!origin && new URL(origin).host === (req.headers.get("host") ?? new URL(req.url).host);
  } catch {
    return false;
  }
}

/** Reads at most MAX bytes, whatever Content-Length claims; null if the body is larger. */
async function readBounded(req: Request): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!req.body) return new Uint8Array(0);
  const reader = req.body.getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX) {
      await reader.cancel();
      return null;
    }
    parts.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.byteLength;
  }
  return out;
}

/** Owner-only screenshot upload. Order: session → origin → type/size → real decode + re-encode → store. */
export async function POST(req: Request) {
  try {
    await requireAdmin();
  } catch {
    return reply(403, { error: "forbidden" });
  }
  if (!sameOrigin(req)) return reply(403, { error: "forbidden" });
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("multipart/form-data")) return reply(415, { error: "unsupported" });
  if (Number(req.headers.get("content-length")) > MAX) return reply(413, { error: "too_large" });

  const bytes = await readBounded(req);
  if (!bytes) return reply(413, { error: "too_large" });
  let files: FormDataEntryValue[];
  try {
    files = (await new Response(bytes, { headers: { "content-type": type } }).formData()).getAll("file");
  } catch {
    return reply(400, { error: "bad_form" });
  }
  if (files.length !== 1 || typeof files[0] === "string") return reply(400, { error: "one_file" });
  const file = files[0];
  if (file.size > LIMITS.bytes) return reply(413, { error: "too_large" });

  try {
    const img = await processImage(Buffer.from(await file.arrayBuffer()));
    const db = getImagesDb();
    if (!db) return reply(503, { error: "unavailable" });
    const id = await saveImage(await db, img);
    return reply(201, { id, w: img.w, h: img.h });
  } catch (e) {
    if (e instanceof ImageError) return reply(e.message === "size" ? 413 : 415, { error: "not_an_image" });
    console.error("upload failed", e);
    return reply(503, { error: "unavailable" });
  }
}
