"use server";

import { revalidateTag } from "next/cache";
import { seed } from "@/content/seed";
import { requireAdmin } from "@/lib/admin/require-admin";
import { CONTENT_TAG } from "@/lib/content/get-content";
import { getContentStore } from "@/lib/content/runtime";
import { draftContent, publishableContent } from "@/lib/content/schema";

const MAX_BYTES = 512_000;
export type Issue = { path: string; message: string };
export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string; issues?: Issue[] };

const issuesOf = (e: { issues: { path: PropertyKey[]; message: string }[] }): Issue[] =>
  e.issues.slice(0, 50).map((i) => ({ path: i.path.map(String).join("."), message: i.message }));

async function store() {
  const s = await getContentStore();
  if (!s) throw new Error("content storage is not configured");
  return s;
}

export async function saveDraft(input: unknown, rev: number): Promise<ActionResult<{ rev: number }>> {
  await requireAdmin();
  if (!Number.isInteger(rev) || rev < 0) return { ok: false, error: "Bad revision" };
  if (Buffer.byteLength(JSON.stringify(input ?? null)) > MAX_BYTES) return { ok: false, error: "Content is larger than 512 KB" };
  const parsed = draftContent.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Some fields are invalid", issues: issuesOf(parsed.error) };
  const r = await (await store()).saveDraft(parsed.data, rev);
  return r.ok ? { ok: true, data: { rev: r.rev } } : { ok: false, error: "Saved elsewhere since you opened this page. Reload to continue." };
}

export async function publish(note: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const n = typeof note === "string" ? note.trim().slice(0, 200) : "";
  const s = await store();
  const draft = await s.getDraft();
  if (!draft) return { ok: false, error: "Nothing to publish" };
  const parsed = publishableContent.safeParse(draft.data);
  if (!parsed.success) return { ok: false, error: "Fix these before publishing", issues: issuesOf(parsed.error) };
  await s.publish(admin.provider, n);
  revalidateTag(CONTENT_TAG);
  return { ok: true, data: null };
}

export async function rollback(id: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  // "builtin" = the content shipped in the code (what the site showed before the first publish)
  const builtin = id === "builtin";
  if (typeof id !== "string" || (!builtin && !/^[0-9a-f-]{36}$/.test(id))) return { ok: false, error: "Unknown version" };
  const s = await store();
  const data = builtin ? seed : await s.version(id);
  if (!data) return { ok: false, error: "Unknown version" };
  const saved = await s.saveDraft(data, (await s.getDraft())?.rev ?? 0);
  if (!saved.ok) return { ok: false, error: "The draft changed meanwhile. Try again." };
  await s.publish(admin.provider, builtin ? "Restore built-in content" : `Rollback to ${id.slice(0, 8)}`);
  revalidateTag(CONTENT_TAG);
  return { ok: true, data: null };
}
