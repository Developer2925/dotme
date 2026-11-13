import { MongoClient } from "mongodb";
import { afterAll, describe, expect, it } from "vitest";
import { deleteImages, ensureImageIndexes, existingImageIds, listImages, readImage, saveImage } from "./store";

const uri = process.env.MONGODB_TEST_URI;
const dbName = `images_test_${Date.now()}`;
let client: MongoClient | undefined;
afterAll(async () => {
  if (client) {
    await client.db(dbName).dropDatabase();
    await client.close();
  }
});

describe.skipIf(!uri)("image store (mongo)", () => {
  it("saves, reads, lists and deletes both variants", async () => {
    client = await new MongoClient(uri!).connect();
    const db = client.db(dbName);
    await ensureImageIndexes(db);
    const id = await saveImage(db, { full: Buffer.from("FULL"), thumb: Buffer.from("TH"), w: 10, h: 5 });
    expect(id).toMatch(/^[0-9a-f]{24}$/);
    expect((await readImage(db, id, "full"))?.toString()).toBe("FULL");
    expect((await readImage(db, id, "thumb"))?.toString()).toBe("TH");
    expect(await readImage(db, "0".repeat(24), "full")).toBeNull();
    expect(await existingImageIds(db, [id, "f".repeat(24)])).toEqual(new Set([id]));
    expect((await listImages(db)).map((i) => [i.id, i.w, i.h])).toEqual([[id, 10, 5]]);
    await deleteImages(db, [id]);
    expect(await readImage(db, id, "full")).toBeNull();
    expect(await db.collection("images.files").countDocuments()).toBe(0);
    expect(await db.collection("images.chunks").countDocuments()).toBe(0);
  }, 30_000);
});
