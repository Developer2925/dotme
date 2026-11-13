import { ICON_KEYS } from "@/content/icon-keys";
import { seed } from "@/content/seed";
import { requireAdminPage } from "@/lib/admin/require-admin";
import { usable } from "@/lib/content/get-content";
import { getContentStore } from "@/lib/content/runtime";
import { draftContent } from "@/lib/content/schema";
import { Editor } from "./editor/editor";

export const dynamic = "force-dynamic";

export default async function ContentPage() {
  await requireAdminPage();
  const store = await getContentStore();
  if (!store) return <p>Content storage is not configured (MONGODB_URI).</p>;
  // always the parsed data: it carries schema defaults (e.g. project images) for content saved before they existed
  const published = usable(await store.latest()) ?? seed;
  const stored = await store.getDraft();
  const parsed = stored ? draftContent.safeParse(stored.data) : null;
  let draft = parsed?.success ? { data: parsed.data, rev: stored!.rev } : null;
  if (!draft) {
    // first visit, or a draft from an older schema: start from what is live
    const r = await store.saveDraft(published, stored?.rev ?? 0);
    draft = { data: published, rev: r.ok ? r.rev : (stored?.rev ?? 0) };
  }
  return <Editor initial={draft.data} rev={draft.rev} published={published} icons={ICON_KEYS} />;
}
