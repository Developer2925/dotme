import { MongoClient, type Db } from "mongodb";

const g = globalThis as { __mongoDb?: Promise<Db> };

/** One cached connection per process. null when MONGODB_URI is unset. A failed connect is retried on the next call. */
export function getDb(): Promise<Db> | null {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;
  g.__mongoDb ??= (async () => {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 4000, maxPoolSize: 5, appName: "portfolio" });
    await client.connect();
    return client.db(process.env.MONGODB_DB || "portfolio");
  })().catch((e) => {
    g.__mongoDb = undefined;
    throw e;
  });
  return g.__mongoDb;
}
