import { randomUUID } from "node:crypto";
import type { SiteContent } from "./schema";

export const KEEP_VERSIONS = 10;
export type VersionMeta = { id: string; publishedAt: Date; by: string; note: string };
export type SaveResult = { ok: true; rev: number } | { ok: false };

export interface ContentStore {
  getDraft(): Promise<{ data: SiteContent; rev: number } | null>;
  /** rev 0 creates the draft; otherwise succeeds only when rev matches (optimistic concurrency). */
  saveDraft(data: SiteContent, rev: number): Promise<SaveResult>;
  /** Copies the draft into a new version and trims history to KEEP_VERSIONS. Throws without a draft. */
  publish(by: string, note: string, now?: Date): Promise<VersionMeta>;
  latest(): Promise<SiteContent | null>;
  versions(): Promise<VersionMeta[]>;
  version(id: string): Promise<SiteContent | null>;
}

/** Dev and tests. Deep-copies on the way in and out so callers can't mutate stored state. */
export function createMemoryContentStore(): ContentStore {
  let draft: { data: SiteContent; rev: number } | null = null;
  let history: (VersionMeta & { data: SiteContent })[] = [];
  const copy = <T,>(x: T): T => structuredClone(x);
  const meta = ({ id, publishedAt, by, note }: VersionMeta): VersionMeta => ({ id, publishedAt, by, note });
  return {
    async getDraft() {
      return draft && copy(draft);
    },
    async saveDraft(data, rev) {
      if ((draft?.rev ?? 0) !== rev) return { ok: false };
      draft = { data: copy(data), rev: rev + 1 };
      return { ok: true, rev: draft.rev };
    },
    async publish(by, note, now = new Date()) {
      if (!draft) throw new Error("no draft to publish");
      const v = { id: randomUUID(), publishedAt: now, by, note, data: copy(draft.data) };
      history = [v, ...history].sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime()).slice(0, KEEP_VERSIONS);
      return meta(v);
    },
    async latest() {
      return history[0] ? copy(history[0].data) : null;
    },
    async versions() {
      return history.map(meta);
    },
    async version(id) {
      const v = history.find((x) => x.id === id);
      return v ? copy(v.data) : null;
    },
  };
}
