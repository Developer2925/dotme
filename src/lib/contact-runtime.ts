import type { ContactStore } from "./contact";
import { createMongoStore } from "./contact-mongo";
import { createMemoryStore } from "./contact-store";
import { getDb } from "./mongo";

const g = globalThis as { __contactStore?: Promise<ContactStore>; __contactMemory?: ContactStore };

/**
 * Which store serves this request:
 *  - MONGODB_URI set → MongoDB (shared connection; indexes ensured once, retried if that failed)
 *  - no URI + `next dev` → in-memory, so the form can be tried before a database exists
 *  - anything else (production without a URI) → null, and the route answers 503. Never falls back to memory in production.
 */
export async function getStore(): Promise<ContactStore | null> {
  const db = getDb();
  if (db) {
    g.__contactStore ??= (async () => {
      const store = createMongoStore(await db);
      await store.ensureIndexes();
      return store;
    })().catch((e) => {
      g.__contactStore = undefined; // retry on the next request
      throw e;
    });
    return g.__contactStore;
  }
  if (process.env.NODE_ENV === "development") {
    g.__contactMemory ??= createMemoryStore();
    return g.__contactMemory;
  }
  return null;
}

export const hashSecret = () => process.env.CONTACT_HASH_SECRET || (process.env.NODE_ENV === "development" ? "dev-only-secret" : "");
