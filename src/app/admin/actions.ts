"use server";

import { revalidateTag } from "next/cache";
import { seed } from "@/content/seed";
import { requireAdmin } from "@/lib/admin/require-admin";
import { CONTENT_TAG } from "@/lib/content/get-content";
import { getContentStore } from "@/lib/content/runtime";
import { draftContent, publishableContent } from "@/lib/content/schema";
import { imageIdsIn, orphanIds } from "@/lib/images/refs";
import { unknownIcons } from "@/lib/content/icons";
import { getImagesDb } from "@/lib/images/runtime";
import { deleteImages, existingImageIds, listImages } from "@/lib/images/store";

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
  const unknown = unknownIcons(parsed.data);
  if (unknown.length) return { ok: false, error: "Unknown icon", issues: unknown.map((i) => ({ path: "icon", message: `No icon named "${i}"` })) };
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
  const unknown = unknownIcons(parsed.data);
  if (unknown.length) return { ok: false, error: "Unknown icon", issues: unknown.map((i) => ({ path: "icon", message: `No icon named "${i}"` })) };
  const missing = await missingImages([...imageIdsIn(parsed.data)]);
  if (missing.length)
    return { ok: false, error: "Some images are missing. Upload them again.", issues: missing.map((m) => ({ path: "projects", message: `image ${m}` })) };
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

/** Referenced ids that are not in image storage (deleted, or storage unavailable). */
async function missingImages(ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  const db = getImagesDb();
  const found = db ? await existingImageIds(await db, ids) : new Set<string>();
  return ids.filter((i) => !found.has(i));
}

const GRACE_MS = 24 * 60 * 60 * 1000;

/** Deletes images referenced by neither the draft nor any kept version, uploaded more than 24 h ago. */
export async function cleanupImages(): Promise<ActionResult<{ deleted: number }>> {
  await requireAdmin();
  const db = getImagesDb();
  if (!db) return { ok: false, error: "MongoDB is not configured" };
  const s = await store();
  const draft = await s.getDraft();
  const versions = await Promise.all((await s.versions()).map((v) => s.version(v.id)));
  const referenced = new Set<string>();
  for (const c of [draft?.data, ...versions]) {
    const parsed = c ? draftContent.safeParse(c) : null;
    if (parsed?.success) for (const id of imageIdsIn(parsed.data)) referenced.add(id);
  }
  const orphans = orphanIds(await listImages(await db), referenced, new Date(), GRACE_MS);
  if (orphans.length) await deleteImages(await db, orphans);
  return { ok: true, data: { deleted: orphans.length } };
}
