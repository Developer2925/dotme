import type { Db } from "mongodb";
import { getDb } from "@/lib/mongo";
import { allowEnv, type AllowEnv } from "./allow";

export const PROVIDERS = ["google", "github"] as const;
export type Provider = (typeof PROVIDERS)[number];
export const isProvider = (v: unknown): v is Provider => typeof v === "string" && (PROVIDERS as readonly string[]).includes(v);

export type ProviderState = { connected: Provider[]; disabled: Provider[] };

export interface ProviderStore {
  /** The owner completed a sign-in with this provider: connected, and allowed again. */
  markConnected(p: Provider): Promise<void>;
  /** Removes the provider: no new sign-ins, and sessions it issued stop working. */
  disconnect(p: Provider): Promise<void>;
  /** Lets the provider sign in again (it is not connected until it does). */
  enable(p: Provider): Promise<void>;
  state(): Promise<ProviderState>;
}

const inOrder = (has: (p: Provider) => boolean) => PROVIDERS.filter(has);

export function createMemoryProviderStore(): ProviderStore {
  const connected = new Set<Provider>();
  const disabled = new Set<Provider>();
  return {
    async markConnected(p) {
      connected.add(p);
      disabled.delete(p);
    },
    async disconnect(p) {
      connected.delete(p);
      disabled.add(p);
    },
    async enable(p) {
      disabled.delete(p);
    },
    async state() {
      return { connected: inOrder((p) => connected.has(p)), disabled: inOrder((p) => disabled.has(p)) };
    },
  };
}

type Doc = { _id: Provider; connectedAt?: Date; disabled?: boolean };

export function createMongoProviderStore(db: Db): ProviderStore {
  const c = db.collection<Doc>("admin_providers");
  return {
    async markConnected(p) {
      await c.updateOne({ _id: p }, { $set: { connectedAt: new Date(), disabled: false } }, { upsert: true });
    },
    async disconnect(p) {
      await c.updateOne({ _id: p }, { $set: { disabled: true }, $unset: { connectedAt: "" } }, { upsert: true });
    },
    async enable(p) {
      await c.updateOne({ _id: p }, { $set: { disabled: false } }, { upsert: true });
    },
    async state() {
      const docs = await c.find().toArray();
      return {
        connected: inOrder((p) => docs.some((d) => d._id === p && d.connectedAt && !d.disabled)),
        disabled: inOrder((p) => docs.some((d) => d._id === p && d.disabled)),
      };
    },
  };
}

const g = globalThis as { __providerMemory?: ProviderStore };

/** Mongo when configured; in-memory under `next dev`; null otherwise. */
export async function getProviderStore(): Promise<ProviderStore | null> {
  const db = getDb();
  if (db) return createMongoProviderStore(await db);
  if (process.env.NODE_ENV === "development") return (g.__providerMemory ??= createMemoryProviderStore());
  return null;
}

export type ProviderStatus = { provider: Provider; connected: boolean; current: boolean; configured: boolean; removable: boolean };

/**
 * What the settings page shows. Connected = not disabled and (signed in before, or the live session's provider).
 * Configured = the allowlist env for it is set; without it nobody can sign in with it, so it cannot be connected.
 * Removable = connected and at least one other provider is connected, so the owner is never locked out.
 */
export function providerStatuses(state: ProviderState, current: string | undefined, env: AllowEnv = allowEnv()): ProviderStatus[] {
  const configured: Record<Provider, boolean> = { google: !!env.googleEmail?.trim(), github: !!env.githubId?.trim() };
  const connected = (p: Provider) => configured[p] && !state.disabled.includes(p) && (p === current || state.connected.includes(p));
  return PROVIDERS.map((provider) => ({
    provider,
    current: provider === current,
    configured: configured[provider],
    connected: connected(provider),
    removable: connected(provider) && PROVIDERS.some((o) => o !== provider && connected(o)),
  }));
}

/** True when sign-ins and sessions from this provider are switched off (disconnected from settings). */
export async function isProviderDisabled(provider: string): Promise<boolean> {
  if (!isProvider(provider)) return false;
  const store = await getProviderStore();
  return !!store && (await store.state()).disabled.includes(provider);
}
