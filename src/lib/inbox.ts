import { ObjectId, type Db } from "mongodb";
import type { MessageDoc } from "./contact";

export const RETENTION = { min: 7, max: 3650, default: 180 } as const;

export function cutoff(days: number, now: Date): Date {
  if (!Number.isInteger(days) || days < RETENTION.min || days > RETENTION.max) throw new Error("retention out of range");
  return new Date(now.getTime() - days * 86_400_000);
}

const messages = (db: Db) => db.collection<MessageDoc>("messages");
const oid = (id: string) => (/^[0-9a-f]{24}$/.test(id) ? new ObjectId(id) : null);

/** Newest first. ipHash never leaves the server. */
export async function listMessages(db: Db, limit = 200) {
  const docs = await messages(db).find({}, { projection: { ipHash: 0 } }).sort({ createdAt: -1 }).limit(limit).toArray();
  return docs.map((d) => ({ id: d._id.toHexString(), name: d.name, email: d.email, message: d.message, locale: d.locale, createdAt: d.createdAt, read: d.read }));
}

export const countUnread = (db: Db) => messages(db).countDocuments({ read: { $ne: true } });

export async function setRead(db: Db, id: string, read: boolean) {
  const _id = oid(id);
  if (_id) await messages(db).updateOne({ _id }, { $set: { read } });
}

export async function deleteMessage(db: Db, id: string) {
  const _id = oid(id);
  if (_id) await messages(db).deleteOne({ _id });
}

export async function purgeOlderThan(db: Db, days: number, now = new Date()) {
  return (await messages(db).deleteMany({ createdAt: { $lt: cutoff(days, now) } })).deletedCount;
}
