import type { Db } from "mongodb";
import { getDb } from "@/lib/mongo";
import { ensureImageIndexes } from "./store";

const g = globalThis as { __imagesDb?: Promise<Db> };

/** The image database with its index ensured once; null when MONGODB_URI is unset (uploads answer 503). */
export function getImagesDb(): Promise<Db> | null {
  const db = getDb();
  if (!db) return null;
  g.__imagesDb ??= db
    .then(async (d) => {
      await ensureImageIndexes(d);
      return d;
    })
    .catch((e) => {
      g.__imagesDb = undefined;
      throw e;
    });
  return g.__imagesDb;
}
