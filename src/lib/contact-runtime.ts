import { MongoClient } from "mongodb";
import type { ContactStore } from "./contact";
import { createMongoStore } from "./contact-mongo";
import { createMemoryStore } from "./contact-store";

const g = globalThis as { __contactStore?: Promise<ContactStore>; __contactMemory?: ContactStore };

/**
 * Which store serves this request:
 *  - MONGODB_URI set → MongoDB (one cached connection, retried if the first attempt failed)
 *  - no URI + `next dev` → in-memory, so the form can be tried before a database exists
 *  - anything else (production without a URI) → null, and the route answers 503. Never falls back to memory in production.
 */
export async function getStore(): Promise<ContactStore | null> {
  const uri = process.env.MONGODB_URI;
  if (uri) {
    g.__contactStore ??= (async () => {
      const client = new MongoClient(uri, { serverSelectionTimeoutMS: 4000, maxPoolSize: 5, appName: "portfolio" });
      await client.connect();
      const store = createMongoStore(client.db(process.env.MONGODB_DB || "portfolio"));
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
