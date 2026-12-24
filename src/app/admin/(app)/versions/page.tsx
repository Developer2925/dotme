import { requireAdminPage } from "@/lib/admin/require-admin";
import { getContentStore } from "@/lib/content/runtime";
import { PageHeader, listBox } from "../page-header";
import { CleanupButton } from "./cleanup-button";
import { RollbackButton } from "./rollback-button";

export const dynamic = "force-dynamic";

const jst = (d: Date) => d.toLocaleString("en-GB", { timeZone: "Asia/Tokyo" });

export default async function Versions() {
  await requireAdminPage();
  const list = (await (await getContentStore())?.versions()) ?? [];
  return (
    <div className="[&>:not(header)]:max-w-4xl">
      <PageHeader title="Published versions" sub="The last 10 are kept. Rolling back publishes that version again; the live version stays in history.">
        <CleanupButton />
      </PageHeader>
      {list.length === 0 && <p className="rounded-xl border border-dashed border-separator p-6 text-sm text-subtle">Nothing published yet. The site shows the built-in content.</p>}
      {list.length === 1 && <p className="mb-4 text-sm text-subtle">Publish again to get a version to roll back to, or restore the built-in content below.</p>}
      <ol className={list.length ? listBox : "hidden"}>
        {list.map((v, i) => (
          <li key={v.id} className="flex flex-wrap items-center gap-4 px-4 py-3.5">
            <span className={`w-8 font-mono text-[13px] ${i === 0 ? "text-foreground" : "text-muted"}`}>v{list.length - i}</span>
            <span className="min-w-0 flex-1">
              <span className={`block text-sm ${i === 0 ? "font-medium" : ""}`}>{v.note || "No note"}</span>
              <time dateTime={v.publishedAt.toISOString()} className="mt-0.5 block font-mono text-[11px] text-muted">
                {jst(v.publishedAt)} JST · {v.by}
              </time>
            </span>
            {i === 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-surface px-2.5 py-1 text-xs font-medium">
                <span aria-hidden className="size-1.5 rounded-full bg-accent" />
                Live
              </span>
            ) : (
              <RollbackButton id={v.id} />
            )}
          </li>
        ))}
      </ol>
      {list.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-separator px-4 py-3.5">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Built-in content</span>
            <span className="block text-sm text-subtle">What the site showed before the first publish</span>
          </span>
          <RollbackButton id="builtin" label="Restore" />
        </div>
      )}
    </div>
  );
}
