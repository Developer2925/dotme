import { handleContact } from "@/lib/contact";
import { getStore, hashSecret } from "@/lib/contact-runtime";

export const runtime = "nodejs"; // the MongoDB driver needs Node, not the edge runtime
export const dynamic = "force-dynamic";

const MAX_BYTES = 16 * 1024;
const headers = { "Cache-Control": "no-store" };
const reply = (status: number, body: Record<string, unknown>, extra: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { ...headers, ...extra } });

/** Reads at most MAX_BYTES; returns null if the body is larger (works even without a Content-Length). */
async function readBounded(req: Request): Promise<string | null> {
  if (!req.body) return "";
  const reader = req.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return reply(415, { error: "unsupported" });
  if (Number(req.headers.get("content-length")) > MAX_BYTES) return reply(413, { error: "too_large" });

  const text = await readBounded(req);
  if (text === null) return reply(413, { error: "too_large" });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return reply(400, { error: "invalid", fields: [] });
  }

  let store;
  try {
    store = await getStore();
  } catch {
    store = null; // connection failure: same answer as "not configured"; details stay in the server log
    console.error("[contact] database connection failed");
  }
  if (!store) return reply(503, { error: "unavailable" });

  // x-forwarded-for is set by the host's proxy; the global cap in handleContact covers hosts where it can be spoofed
  const ip = (req.headers.get("x-forwarded-for")?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "unknown").trim().slice(0, 64);
  const result = await handleContact(
    { body, ip, origin: req.headers.get("origin"), host: req.headers.get("host") },
    { store, secret: hashSecret() },
  );
  return reply(result.status, result.body, result.retryAfter ? { "Retry-After": String(result.retryAfter) } : {});
}
