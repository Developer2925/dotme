import type { Db } from "mongodb";
import type { ContactStore, MessageDoc } from "./contact";

type RateDoc = { _id: string; count: number; expiresAt: Date };

export type MongoContactStore = ContactStore & { ensureIndexes(): Promise<void> };

export function createMongoStore(db: Db): MongoContactStore {
  const limits = db.collection<RateDoc>("rate_limits");
  const messages = db.collection<MessageDoc>("messages");

  return {
    async ensureIndexes() {
      // TTL: Mongo deletes a rate-limit document once its window has passed (sweep runs about every 60 s)
      await limits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
      await messages.createIndex({ createdAt: -1 });
    },

    async hitRateLimit(key, windowMs, now) {
      const fresh = new Date(now.getTime() + windowMs);
      // one atomic upsert: inside a live window count + 1, otherwise start a new window at 1
      const doc = await limits.findOneAndUpdate(
        { _id: key },
        [
          {
            $set: {
              count: { $cond: [{ $gt: ["$expiresAt", now] }, { $add: ["$count", 1] }, 1] },
              expiresAt: { $cond: [{ $gt: ["$expiresAt", now] }, "$expiresAt", fresh] },
            },
          },
        ],
        { upsert: true, returnDocument: "after" },
      );
      if (!doc) throw new Error("rate limit upsert returned nothing");
      return doc.count;
    },

    async saveMessage(doc) {
      await messages.insertOne({ ...doc });
    },
  };
}
