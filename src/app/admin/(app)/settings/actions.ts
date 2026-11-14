"use server";

import { revalidatePath } from "next/cache";
import { signIn, signOut } from "@/auth";
import { getProviderStore, isProvider, providerStatuses } from "@/lib/admin/providers";
import { requireAdmin } from "@/lib/admin/require-admin";

/** Starts the OAuth flow for another provider. The allowlist check in auth.ts still decides whether it succeeds. */
export async function connectProvider(provider: string) {
  const me = await requireAdmin();
  if (!isProvider(provider)) return;
  const store = await getProviderStore();
  // the new sign-in replaces this session, so record the method in use now or it would read as never connected
  if (isProvider(me.provider)) await store?.markConnected(me.provider);
  await store?.enable(provider); // lifts an earlier disconnect so the sign-in is accepted
  await signIn(provider, { redirectTo: "/admin/settings" });
}

/** Removes a sign-in method. Refused when it is the only connected one, so the owner can never lock themselves out. */
export async function disconnectProvider(provider: string): Promise<{ ok: boolean; error?: string }> {
  const me = await requireAdmin();
  const store = await getProviderStore();
  if (!isProvider(provider) || !store) return { ok: false, error: "Not available" };
  const status = providerStatuses(await store.state(), me.provider).find((s) => s.provider === provider);
  if (!status?.removable) return { ok: false, error: "This is the only connected sign-in method" };
  await store.disconnect(provider);
  // the session came from the method just removed: it is no longer valid
  if (provider === me.provider) await signOut({ redirectTo: "/admin/login" });
  revalidatePath("/admin/settings");
  return { ok: true };
}

export async function signOutAdmin() {
  await signOut({ redirectTo: "/admin/login" });
}
