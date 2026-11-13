import { unstable_cache } from "next/cache";
import { draftMode } from "next/headers";
import { seed } from "@/content/seed";
import { isAdmin } from "@/lib/admin/require-admin";
import { getContentStore } from "./runtime";
import { publishableContent, type SiteContent } from "./schema";

export const CONTENT_TAG = "content";

/** Only content that passes the publish schema reaches visitors; anything else means "use the seed". */
export function usable(doc: unknown): SiteContent | null {
  const r = publishableContent.safeParse(doc);
  return r.success ? r.data : null;
}

const readPublished = unstable_cache(async () => (await getContentStore())?.latest() ?? null, ["content-latest"], {
  tags: [CONTENT_TAG],
});

/** Latest published content or the seed. Safe outside a request (generateStaticParams). Never throws. */
export async function getPublishedContent(): Promise<SiteContent> {
  try {
    return usable(await readPublished()) ?? seed;
  } catch (e) {
    console.error("content: read failed, using seed", e);
    return seed;
  }
}

/** Draft (admin preview only) → latest published → seed. Request scope only. Never throws. */
export async function getContent(): Promise<SiteContent> {
  try {
    // draftMode() is static-safe; isAdmin() reads cookies, so it only runs inside an active preview
    if ((await draftMode()).isEnabled && (await isAdmin())) {
      const draft = await (await getContentStore())?.getDraft();
      const parsed = draft && usable(draft.data);
      if (parsed) return parsed;
    }
  } catch (e) {
    console.error("content: draft read failed", e);
  }
  return getPublishedContent();
}
