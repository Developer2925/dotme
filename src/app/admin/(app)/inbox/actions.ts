"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin/require-admin";
import { deleteMessage, purgeOlderThan, setRead } from "@/lib/inbox";
import { getDb } from "@/lib/mongo";

async function db() {
  const d = getDb();
  if (!d) throw new Error("MongoDB is not configured");
  return d;
}

export async function toggleRead(id: string, read: boolean) {
  await requireAdmin();
  await setRead(await db(), String(id), read === true);
  revalidatePath("/admin/inbox");
}

export async function removeMessage(id: string) {
  await requireAdmin();
  await deleteMessage(await db(), String(id));
  revalidatePath("/admin/inbox");
}

export async function purge(form: FormData) {
  await requireAdmin();
  await purgeOlderThan(await db(), Number(form.get("days")));
  revalidatePath("/admin/inbox");
}
