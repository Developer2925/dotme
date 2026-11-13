import type { ContactStore, MessageDoc } from "./contact";

type MemoryStore = ContactStore & { messages: MessageDoc[] };

/** In-process store: unit tests and `next dev` without a database. Never used in production. */
export function createMemoryStore(): MemoryStore {
  const windows = new Map<string, { count: number; expiresAt: number }>();
  const messages: MessageDoc[] = [];
  return {
    messages,
    async hitRateLimit(key, windowMs, now) {
      const w = windows.get(key);
      if (w && w.expiresAt > now.getTime()) {
        w.count += 1;
        return w.count;
      }
      windows.set(key, { count: 1, expiresAt: now.getTime() + windowMs });
      return 1;
    },
    async saveMessage(doc) {
      messages.push(doc);
    },
  };
}
