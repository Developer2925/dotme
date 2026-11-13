import { describe, expect, it } from "vitest";
import { handleContact, LIMITS, type ContactStore } from "./contact";
import { createMemoryStore } from "./contact-store";

const valid = { name: "  Ada Lovelace ", email: " ADA@Example.COM ", message: "Hello there, this is a test.", locale: "en", hp: "" };
const meta = { ip: "203.0.113.7", origin: null as string | null, host: "localhost:3000" };
const deps = (store: ContactStore = createMemoryStore()) => ({ store, secret: "test-secret", now: () => new Date("2026-11-13T10:00:00Z") });
const send = (body: unknown, m: Partial<typeof meta> = {}, d = deps()) => handleContact({ body, ...meta, ...m }, d);

describe("handleContact", () => {
  it("stores a valid message, trimmed and with a lower-cased email", async () => {
    const store = createMemoryStore();
    const res = await send(valid, {}, deps(store));
    expect(res.status).toBe(201);
    expect(store.messages).toHaveLength(1);
    expect(store.messages[0]).toMatchObject({ name: "Ada Lovelace", email: "ada@example.com", locale: "en", read: false });
  });

  it("never stores the raw IP, only a stable keyed hash", async () => {
    const store = createMemoryStore();
    await send(valid, {}, deps(store));
    await send(valid, {}, deps(store));
    const [a, b] = store.messages;
    expect(JSON.stringify(a)).not.toContain(meta.ip);
    expect(a.ipHash).toMatch(/^[0-9a-f]{32}$/);
    expect(a.ipHash).toBe(b.ipHash);
  });

  it("strips control characters", async () => {
    const store = createMemoryStore();
    await send({ ...valid, message: "Hello\u0000 wor\u0007ld, long enough" }, {}, deps(store));
    expect(store.messages[0].message).toBe("Hello world, long enough");
  });

  it("keeps newlines in the message", async () => {
    const store = createMemoryStore();
    await send({ ...valid, message: "line one here\nline two here" }, {}, deps(store));
    expect(store.messages[0].message).toBe("line one here\nline two here");
  });

  it("honeypot: pretends success, stores nothing", async () => {
    const store = createMemoryStore();
    const res = await send({ ...valid, hp: "http://spam.example" }, {}, deps(store));
    expect(res.status).toBe(200);
    expect(store.messages).toHaveLength(0);
  });

  describe("validation → 400 naming only the failing fields", () => {
    it("missing name", async () => expect(await send({ ...valid, name: "   " })).toMatchObject({ status: 400, body: { fields: ["name"] } }));
    it("bad email", async () => expect(await send({ ...valid, email: "nope" })).toMatchObject({ status: 400, body: { fields: ["email"] } }));
    it("message too short", async () => expect(await send({ ...valid, message: "hi" })).toMatchObject({ status: 400, body: { fields: ["message"] } }));
    it("message too long", async () =>
      expect(await send({ ...valid, message: "x".repeat(LIMITS.message + 1) })).toMatchObject({ status: 400, body: { fields: ["message"] } }));
    it("unknown locale", async () => expect(await send({ ...valid, locale: "fr" })).toMatchObject({ status: 400 }));
    it("unexpected extra fields", async () => expect((await send({ ...valid, admin: true })).status).toBe(400));
    it("operator objects instead of strings (NoSQL injection shape)", async () => {
      const store = createMemoryStore();
      const res = await send({ ...valid, name: { $gt: "" }, email: { $ne: null } }, {}, deps(store));
      expect(res.status).toBe(400);
      expect(store.messages).toHaveLength(0);
    });
    it("non-object bodies", async () => {
      for (const body of [null, "x", 42, [], undefined]) expect((await send(body)).status).toBe(400);
    });
  });

  it("rejects a cross-origin browser post, allows same-origin and header-less clients", async () => {
    expect((await send(valid, { origin: "https://evil.example" })).status).toBe(403);
    expect((await send(valid, { origin: "http://localhost:3000" })).status).toBe(201);
    expect((await send(valid, { origin: null })).status).toBe(201);
    expect((await send(valid, { origin: "not a url" })).status).toBe(403);
  });

  describe("rate limiting", () => {
    it("allows 5 per IP per window, then 429 with Retry-After", async () => {
      const d = deps();
      for (let i = 0; i < LIMITS.perIp; i++) expect((await send(valid, {}, d)).status).toBe(201);
      const res = await send(valid, {}, d);
      expect(res.status).toBe(429);
      expect(res.retryAfter).toBeGreaterThan(0);
    });
    it("another IP is unaffected", async () => {
      const d = deps();
      for (let i = 0; i < LIMITS.perIp + 1; i++) await send(valid, {}, d);
      expect((await send(valid, { ip: "198.51.100.9" }, d)).status).toBe(201);
    });
    it("a global cap stops floods even when the IP header is spoofed per request", async () => {
      const d = deps();
      let last = 0;
      for (let i = 0; i < LIMITS.global + 1; i++) last = (await send(valid, { ip: `10.0.${i >> 8}.${i & 255}` }, d)).status;
      expect(last).toBe(429);
    });
    it("invalid requests do not burn the rate limit", async () => {
      const d = deps();
      for (let i = 0; i < 20; i++) await send({ ...valid, email: "bad" }, {}, d);
      expect((await send(valid, {}, d)).status).toBe(201);
    });
    it("the window resets after it expires", async () => {
      const store = createMemoryStore();
      let t = new Date("2026-11-13T10:00:00Z");
      const d = { store, secret: "s", now: () => t };
      for (let i = 0; i < LIMITS.perIp + 1; i++) await send(valid, {}, d);
      expect((await send(valid, {}, d)).status).toBe(429);
      t = new Date(t.getTime() + LIMITS.windowMs + 1000);
      expect((await send(valid, {}, d)).status).toBe(201);
    });
  });

  it("fails closed with 503 and no details when the store throws", async () => {
    const broken: ContactStore = {
      hitRateLimit: async () => {
        throw new Error("connect ECONNREFUSED mongodb://user:pw@host");
      },
      saveMessage: async () => {},
    };
    const res = await send(valid, {}, deps(broken));
    expect(res.status).toBe(503);
    expect(JSON.stringify(res.body)).not.toContain("mongodb");
  });

  it("fails closed with 503 when no hash secret is configured", async () => {
    const res = await handleContact({ body: valid, ...meta }, { store: createMemoryStore(), secret: "" });
    expect(res.status).toBe(503);
  });
});
