"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin/require-admin";
import { lookupRepo } from "@/lib/repos/github";
import { REPOS_TAG } from "@/lib/repos/get-tracked";
import { MAX_TRACKED, getRepoStore } from "@/lib/repos/store";

const MESSAGES = {
  "invalid-name": "Use the repository name only, e.g. dotme.",
  "not-found": "No such repository on Developer2925 (or the token can't see it).",
  "wrong-owner": "That repository isn't owned by Developer2925.",
  "github-error": "GitHub didn't answer. Try again.",
} as const;

async function deps() {
  const store = await getRepoStore();
  const token = process.env.GITHUB_TOKEN;
  const ownerId = process.env.ADMIN_GITHUB_ID;
  if (!store || !token || !ownerId) throw new Error("Repositories need MONGODB_URI, GITHUB_TOKEN and ADMIN_GITHUB_ID");
  return { store, token, ownerId };
}

const done = () => {
  revalidateTag(REPOS_TAG);
  revalidatePath("/admin/repos");
};

export async function addRepo(_: string | null, form: FormData): Promise<string | null> {
  await requireAdmin();
  const { store, token, ownerId } = await deps();
  if ((await store.list()).length >= MAX_TRACKED) return `Up to ${MAX_TRACKED} repositories.`;
  const r = await lookupRepo(String(form.get("name") ?? "").trim(), { token, ownerId });
  if (!r.ok) return MESSAGES[r.error];
  await store.add(r.repo);
  done();
  return null;
}

export async function setShowName(id: number, show: boolean) {
  await requireAdmin();
  if (!Number.isSafeInteger(id)) return;
  await (await deps()).store.setShowName(id, show === true);
  done();
}

export async function removeRepo(id: number) {
  await requireAdmin();
  if (!Number.isSafeInteger(id)) return;
  await (await deps()).store.remove(id);
  done();
}
