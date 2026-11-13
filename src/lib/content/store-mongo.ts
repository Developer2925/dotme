import { randomUUID } from "node:crypto";
import type { Db } from "mongodb";
import type { SiteContent } from "./schema";
import { KEEP_VERSIONS, type ContentStore } from "./store";

type DraftDoc = { _id: "draft"; data: SiteContent; rev: number; updatedAt: Date };
type VersionDoc = { _id: string; data: SiteContent; publishedAt: Date; by: string; note: string };

/** prefix only exists so integration tests get isolated collections. */
export function createMongoContentStore(db: Db, prefix = ""): ContentStore {
  const drafts = db.collection<DraftDoc>(`${prefix}content_draft`);
  const versions = db.collection<VersionDoc>(`${prefix}content_versions`);

  return {
    async getDraft() {
      const d = await drafts.findOne({ _id: "draft" });
      return d && { data: d.data, rev: d.rev };
    },
    async saveDraft(data, rev) {
      const now = new Date();
      if (rev === 0) {
        try {
          await drafts.insertOne({ _id: "draft", data, rev: 1, updatedAt: now });
          return { ok: true, rev: 1 };
        } catch (e) {
          if ((e as { code?: number }).code === 11000) return { ok: false }; // someone created it first
          throw e;
        }
      }
      const r = await drafts.updateOne({ _id: "draft", rev }, { $set: { data, rev: rev + 1, updatedAt: now } });
      return r.matchedCount === 1 ? { ok: true, rev: rev + 1 } : { ok: false };
    },
    async publish(by, note, now = new Date()) {
      const d = await drafts.findOne({ _id: "draft" });
      if (!d) throw new Error("no draft to publish");
      const doc: VersionDoc = { _id: randomUUID(), data: d.data, publishedAt: now, by, note };
      await versions.insertOne(doc);
      const old = await versions.find({}, { projection: { _id: 1 } }).sort({ publishedAt: -1 }).skip(KEEP_VERSIONS).toArray();
      if (old.length) await versions.deleteMany({ _id: { $in: old.map((o) => o._id) } });
      return { id: doc._id, publishedAt: now, by, note };
    },
    async latest() {
      const v = await versions.find().sort({ publishedAt: -1 }).limit(1).next();
      return v?.data ?? null;
    },
    async versions() {
      const list = await versions.find({}, { projection: { data: 0 } }).sort({ publishedAt: -1 }).toArray();
      return list.map((v) => ({ id: v._id, publishedAt: v.publishedAt, by: v.by, note: v.note }));
    },
    async version(id) {
      return (await versions.findOne({ _id: id }))?.data ?? null;
    },
  };
}
