import { getDb } from "@/lib/mongo";
import { createMemoryContentStore, type ContentStore } from "./store";
import { createMongoContentStore } from "./store-mongo";

const g = globalThis as { __contentMemory?: ContentStore };

/** Mongo when configured; in-memory under `next dev`; null otherwise (the site uses the seed). */
export async function getContentStore(): Promise<ContentStore | null> {
  const db = getDb();
  if (db) return createMongoContentStore(await db);
  if (process.env.NODE_ENV === "development") return (g.__contentMemory ??= createMemoryContentStore());
  return null;
}
