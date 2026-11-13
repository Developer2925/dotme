import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { isAdmin } from "@/lib/admin/require-admin";

/** Turns on draft preview for the signed-in owner, then opens the public page. */
export async function GET(request: Request) {
  if (!(await isAdmin())) return new Response("Forbidden", { status: 403 });
  const locale = new URL(request.url).searchParams.get("locale") ?? "en";
  (await draftMode()).enable();
  redirect(`/${isLocale(locale) ? locale : "en"}`);
}
