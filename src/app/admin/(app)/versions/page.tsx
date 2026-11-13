import { requireAdminPage } from "@/lib/admin/require-admin";
import { getContentStore } from "@/lib/content/runtime";
import { RollbackButton } from "./rollback-button";

export const dynamic = "force-dynamic";

const jst = (d: Date) => d.toLocaleString("en-GB", { timeZone: "Asia/Tokyo" });

export default async function Versions() {
  await requireAdminPage();
  const list = (await (await getContentStore())?.versions()) ?? [];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Published versions</h1>
      <p className="text-sm text-muted">The last 10 are kept. Rolling back publishes that version again.</p>
      {list.length === 0 && <p className="text-muted">Nothing published yet. The site shows the built-in content.</p>}
      <ol className="space-y-2">
        {list.map((v, i) => (
          <li key={v.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-separator p-3 text-sm">
            <time dateTime={v.publishedAt.toISOString()}>{jst(v.publishedAt)} JST</time>
            <span className="text-muted">
              {v.note || "—"} · {v.by}
            </span>
            <span className="ml-auto">{i === 0 ? <span className="text-success">Live</span> : <RollbackButton id={v.id} />}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
