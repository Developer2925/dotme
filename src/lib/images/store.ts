import { GridFSBucket, ObjectId, type Db } from "mongodb";
import type { ProcessedImage } from "./process";

export type Variant = "full" | "thumb";
export type StoredImage = { id: string; w: number; h: number; bytes: number; uploadedAt: Date };
type Meta = { imageId: string; variant: Variant; w: number; h: number };
type FileDoc = { _id: ObjectId; length: number; uploadDate: Date; metadata: Meta };

const bucket = (db: Db) => new GridFSBucket(db, { bucketName: "images" });
const files = (db: Db) => db.collection<FileDoc>("images.files");

export async function ensureImageIndexes(db: Db) {
  await files(db).createIndex({ "metadata.imageId": 1, "metadata.variant": 1 });
}

/** Stores both variants under one logical id (24-hex). */
export async function saveImage(db: Db, img: ProcessedImage): Promise<string> {
  const id = new ObjectId().toHexString();
  for (const [variant, data] of [
    ["full", img.full],
    ["thumb", img.thumb],
  ] as const) {
    const metadata: Meta = { imageId: id, variant, w: img.w, h: img.h };
    await new Promise<void>((resolve, reject) =>
      bucket(db)
        .openUploadStream(`${id}-${variant}.webp`, { metadata })
        .on("finish", () => resolve())
        .on("error", reject)
        .end(data),
    );
  }
  return id;
}

export async function readImage(db: Db, id: string, variant: Variant): Promise<Buffer | null> {
  const f = await files(db).findOne({ "metadata.imageId": id, "metadata.variant": variant });
  if (!f) return null;
  const chunks: Buffer[] = [];
  for await (const c of bucket(db).openDownloadStream(f._id)) chunks.push(c as Buffer);
  return Buffer.concat(chunks);
}

export async function existingImageIds(db: Db, ids: string[]): Promise<Set<string>> {
  const found = await files(db)
    .find({ "metadata.imageId": { $in: ids }, "metadata.variant": "full" }, { projection: { metadata: 1 } })
    .toArray();
  return new Set(found.map((f) => f.metadata.imageId));
}

export async function listImages(db: Db): Promise<StoredImage[]> {
  const list = await files(db).find({ "metadata.variant": "full" }).sort({ uploadDate: 1 }).toArray();
  return list.map((f) => ({ id: f.metadata.imageId, w: f.metadata.w, h: f.metadata.h, bytes: f.length, uploadedAt: f.uploadDate }));
}

export async function deleteImages(db: Db, ids: string[]) {
  const list = await files(db).find({ "metadata.imageId": { $in: ids } }, { projection: { _id: 1 } }).toArray();
  for (const f of list) await bucket(db).delete(f._id);
}
