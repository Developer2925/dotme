import { draftMode } from "next/headers";
import { redirect } from "next/navigation";

/** Only clears the preview cookie, so it needs no auth. */
export async function GET() {
  (await draftMode()).disable();
  redirect("/admin");
}
