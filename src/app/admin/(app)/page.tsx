import { ICON_KEYS } from "@/content/icon-keys";
import { seed } from "@/content/seed";
import { requireAdminPage } from "@/lib/admin/require-admin";
import { getContentStore } from "@/lib/content/runtime";
import { draftContent } from "@/lib/content/schema";
import { Editor } from "./editor/editor";

export const dynamic = "force-dynamic";

export default async function ContentPage() {
  await requireAdminPage();
  const store = await getContentStore();
  if (!store) return <p>Content storage is not configured (MONGODB_URI).</p>;
  const published = (await store.latest()) ?? seed;
  let draft = await store.getDraft();
  if (!draft || !draftContent.safeParse(draft.data).success) {
    // first visit, or a draft from an older schema: start from what is live
    const r = await store.saveDraft(published, draft?.rev ?? 0);
    draft = { data: published, rev: r.ok ? r.rev : (draft?.rev ?? 0) };
  }
  return <Editor initial={draft.data} rev={draft.rev} published={published} icons={ICON_KEYS} />;
}
