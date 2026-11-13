import { MongoClient } from "mongodb";
import { afterAll, describe, expect, it } from "vitest";
import { seed } from "@/content/seed";
import { KEEP_VERSIONS, createMemoryContentStore, type ContentStore } from "./store";
import { createMongoContentStore } from "./store-mongo";

const uri = process.env.MONGODB_TEST_URI;
let client: MongoClient | undefined;
const dbName = `content_test_${Date.now()}`;
afterAll(async () => {
  if (client) {
    await client.db(dbName).dropDatabase();
    await client.close();
  }
});

const factories: [string, () => Promise<ContentStore>][] = [["memory", async () => createMemoryContentStore()]];
if (uri)
  factories.push([
    "mongo",
    async () => {
      client ??= await new MongoClient(uri).connect();
      // fresh collections per test via a random prefix
      return createMongoContentStore(client.db(dbName), `run${Math.random().toString(36).slice(2, 8)}_`);
    },
  ]);

describe.each(factories)("content store (%s)", (_, make) => {
  it("creates a draft at rev 0 and rejects a stale rev", async () => {
    const s = await make();
    expect(await s.getDraft()).toBeNull();
    expect(await s.saveDraft(seed, 0)).toEqual({ ok: true, rev: 1 });
    expect(await s.saveDraft(seed, 0)).toEqual({ ok: false });
    expect(await s.saveDraft(seed, 1)).toEqual({ ok: true, rev: 2 });
    expect((await s.getDraft())?.rev).toBe(2);
  });
  it("publishes the draft and keeps only the newest versions", async () => {
    const s = await make();
    await s.saveDraft(seed, 0);
    expect(await s.latest()).toBeNull();
    for (let i = 0; i < KEEP_VERSIONS + 2; i++) await s.publish("github", `v${i}`, new Date(2026, 0, 1, 0, i));
    const list = await s.versions();
    expect(list).toHaveLength(KEEP_VERSIONS);
    expect(list[0].note).toBe(`v${KEEP_VERSIONS + 1}`);
    expect(await s.latest()).toEqual(seed);
    expect(await s.version(list[0].id)).toEqual(seed);
    expect(await s.version("missing")).toBeNull();
  }, 30_000); // ~36 round trips when run against Atlas
  it("publish without a draft throws", async () => {
    await expect((await make()).publish("github", "", new Date())).rejects.toThrow();
  });
  it("returned drafts are copies", async () => {
    const s = await make();
    await s.saveDraft(seed, 0);
    const d = await s.getDraft();
    d!.data.hero.greeting.en = "changed";
    expect((await s.getDraft())!.data.hero.greeting.en).toBe(seed.hero.greeting.en);
  });
});
