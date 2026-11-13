import type { Db } from "mongodb";
import { getDb } from "@/lib/mongo";
import type { RepoRef } from "./github";

export type TrackedRepo = RepoRef & { showName: boolean; addedAt: Date };

export interface RepoStore {
  list(): Promise<TrackedRepo[]>;
  /** Idempotent. Private repos start with the name hidden. */
  add(repo: RepoRef): Promise<void>;
  setShowName(id: number, show: boolean): Promise<void>;
  remove(id: number): Promise<void>;
}

export const MAX_TRACKED = 12;

export function createMemoryRepoStore(): RepoStore {
  let repos: TrackedRepo[] = [];
  return {
    async list() {
      return repos.map((r) => ({ ...r }));
    },
    async add(r) {
      if (!repos.some((x) => x.id === r.id)) repos.push({ ...r, showName: !r.private, addedAt: new Date() });
    },
    async setShowName(id, show) {
      repos = repos.map((r) => (r.id === id ? { ...r, showName: show } : r));
    },
    async remove(id) {
      repos = repos.filter((r) => r.id !== id);
    },
  };
}

type Doc = { _id: number; name: string; private: boolean; showName: boolean; addedAt: Date };

export function createMongoRepoStore(db: Db): RepoStore {
  const c = db.collection<Doc>("tracked_repos");
  return {
    async list() {
      const docs = await c.find().sort({ addedAt: 1 }).toArray();
      return docs.map((d) => ({ id: d._id, name: d.name, private: d.private, showName: d.showName, addedAt: d.addedAt }));
    },
    async add(r) {
      await c.updateOne({ _id: r.id }, { $setOnInsert: { name: r.name, private: r.private, showName: !r.private, addedAt: new Date() } }, { upsert: true });
    },
    async setShowName(id, show) {
      await c.updateOne({ _id: id }, { $set: { showName: show } });
    },
    async remove(id) {
      await c.deleteOne({ _id: id });
    },
  };
}

const g = globalThis as { __repoMemory?: RepoStore };

/** Mongo when configured; in-memory under `next dev`; null otherwise. */
export async function getRepoStore(): Promise<RepoStore | null> {
  const db = getDb();
  if (db) return createMongoRepoStore(await db);
  if (process.env.NODE_ENV === "development") return (g.__repoMemory ??= createMemoryRepoStore());
  return null;
}
