"use server";

import { signIn } from "@/auth";
import { isProvider } from "@/lib/admin/providers";

/** Starts the OAuth flow. Called from a client component, so the provider name is checked against the fixed list. */
export async function signInWith(provider: string) {
  if (!isProvider(provider)) return;
  await signIn(provider, { redirectTo: "/admin" });
}
