import { createHmac } from "node:crypto";
import { z } from "zod";
import { LIMITS as FIELD_LIMITS } from "./contact-limits";

export const LIMITS = {
  ...FIELD_LIMITS,
  minMessage: 10,
  perIp: 5,
  global: 60,
  windowMs: 60 * 60 * 1000,
} as const;

export type MessageDoc = {
  name: string;
  email: string;
  message: string;
  locale: "en" | "ja";
  ipHash: string;
  createdAt: Date;
  read: boolean;
};

export interface ContactStore {
  /** Atomically count one hit on `key` inside a fixed window; returns the count including this hit. */
  hitRateLimit(key: string, windowMs: number, now: Date): Promise<number>;
  saveMessage(doc: MessageDoc): Promise<void>;
}

// strips C0 controls except tab/newline/carriage return, plus DEL
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();

const contactSchema = z
  .object({
    name: z.string().transform(clean).pipe(z.string().min(1).max(LIMITS.name)),
    email: z
      .string()
      .transform((s) => clean(s).toLowerCase())
      .pipe(z.string().max(LIMITS.email).pipe(z.email())),
    message: z.string().transform(clean).pipe(z.string().min(LIMITS.minMessage).max(LIMITS.message)),
    locale: z.enum(["en", "ja"]),
    hp: z.string().max(200),
  })
  .strict();

export type ContactInput = { body: unknown; ip: string; origin: string | null; host: string | null };
export type ContactDeps = { store: ContactStore; secret: string; now?: () => Date };
export type ContactResult = { status: 200 | 201 | 400 | 403 | 429 | 503; body: Record<string, unknown>; retryAfter?: number };

const sameOrigin = (origin: string | null, host: string | null) => {
  if (origin === null) return true; // non-browser clients send no Origin; browsers always do on cross-site posts
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
};

/** Keyed hash: lets us rate-limit per visitor without ever storing the IP. */
export const hashIp = (ip: string, secret: string) => createHmac("sha256", secret).update(ip).digest("hex").slice(0, 32);

/**
 * Order matters: origin → validate → honeypot → rate limit → save. Invalid requests never touch the database,
 * so they cannot burn a visitor's quota or fill the store.
 */
export async function handleContact(input: ContactInput, deps: ContactDeps): Promise<ContactResult> {
  const now = deps.now?.() ?? new Date();
  if (!deps.secret) return { status: 503, body: { error: "unavailable" } };
  if (!sameOrigin(input.origin, input.host)) return { status: 403, body: { error: "forbidden" } };

  const parsed = contactSchema.safeParse(input.body);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((i) => String(i.path[0] ?? "form")))];
    return { status: 400, body: { error: "invalid", fields } };
  }
  const { hp, ...data } = parsed.data;
  if (hp) return { status: 200, body: { ok: true } }; // bots get the same answer as people

  try {
    const ipHash = hashIp(input.ip, deps.secret);
    const [perIp, global] = await Promise.all([
      deps.store.hitRateLimit(`ip:${ipHash}`, LIMITS.windowMs, now),
      // global cap: header spoofing can dodge the per-IP limit, not this one
      deps.store.hitRateLimit("global", LIMITS.windowMs, now),
    ]);
    if (perIp > LIMITS.perIp || global > LIMITS.global) {
      return { status: 429, body: { error: "rate_limited" }, retryAfter: Math.ceil(LIMITS.windowMs / 1000) };
    }
    await deps.store.saveMessage({ ...data, ipHash, createdAt: now, read: false });
    return { status: 201, body: { ok: true } };
  } catch (e) {
    // name only: driver errors can carry connection strings
    console.error("[contact] store failure:", e instanceof Error ? e.name : "unknown");
    return { status: 503, body: { error: "unavailable" } };
  }
}
