import { MongoClient } from "mongodb";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createMongoStore } from "./contact-mongo";

// Opt-in: MONGODB_TEST_URI=mongodb+srv://… npm test   (uses a throw-away database and drops it)
const uri = process.env.MONGODB_TEST_URI;

describe.skipIf(!uri)("Mongo contact store (real database)", () => {
  const dbName = `portfolio_test_${Date.now()}`;
  let client: MongoClient;
  let store: ReturnType<typeof createMongoStore>;

  beforeAll(async () => {
    client = new MongoClient(uri!, { serverSelectionTimeoutMS: 8000 });
    await client.connect();
    store = createMongoStore(client.db(dbName));
    await store.ensureIndexes();
  });
  afterAll(async () => {
    await client?.db(dbName).dropDatabase();
    await client?.close();
  });

  const t0 = new Date("2026-11-13T10:00:00Z");

  it("counts hits inside a window", async () => {
    expect(await store.hitRateLimit("k1", 3_600_000, t0)).toBe(1);
    expect(await store.hitRateLimit("k1", 3_600_000, t0)).toBe(2);
  });
  it("starts a fresh window after expiry", async () => {
    await store.hitRateLimit("k2", 1000, t0);
    expect(await store.hitRateLimit("k2", 1000, new Date(t0.getTime() + 5000))).toBe(1);
  });
  it("is atomic under concurrency (no lost increments)", async () => {
    const counts = await Promise.all(Array.from({ length: 25 }, () => store.hitRateLimit("k3", 3_600_000, t0)));
    expect(Math.max(...counts)).toBe(25);
    expect(new Set(counts).size).toBe(25);
  });
  it("saves a message", async () => {
    await store.saveMessage({ name: "A", email: "a@b.co", message: "hello there world", locale: "en", ipHash: "x", createdAt: t0, read: false });
    expect(await client.db(dbName).collection("messages").countDocuments()).toBe(1);
  });
  it("created the TTL index", async () => {
    const idx = await client.db(dbName).collection("rate_limits").indexes();
    expect(idx.some((i) => i.key.expiresAt === 1 && i.expireAfterSeconds === 0)).toBe(true);
  });
});
