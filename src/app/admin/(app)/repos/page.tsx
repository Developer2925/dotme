import { requireAdminPage } from "@/lib/admin/require-admin";
import { listOwnedRepos } from "@/lib/repos/github";
import { getRepoStore } from "@/lib/repos/store";
import { PageHeader, listBox } from "../page-header";
import { AddRepoForm } from "./add-repo-form";
import { RepoRow } from "./repo-row";

export const dynamic = "force-dynamic";

export default async function Repos() {
  await requireAdminPage();
  const list = (await (await getRepoStore())?.list()) ?? [];
  const token = process.env.GITHUB_TOKEN;
  const ownerId = process.env.ADMIN_GITHUB_ID;
  const ready = !!token && !!ownerId;
  // suggestions skip repos already tracked
  const tracked = new Set(list.map((r) => r.id));
  const suggestions = ready ? (await listOwnedRepos({ token, ownerId })).filter((r) => !tracked.has(r.id)) : [];
  return (
    <div className="[&>:not(header)]:max-w-4xl">
      <PageHeader title="Repositories" sub="Only repositories owned by Developer2925. Stats refresh hourly and show under GitHub activity on the site." />
      {!ready && <p className="mb-6 text-sm text-kin">Set GITHUB_TOKEN and ADMIN_GITHUB_ID to track repositories.</p>}
      <AddRepoForm suggestions={suggestions} />
      <div className="mb-3 mt-8 flex items-baseline justify-between">
        <h2 className="text-sm font-medium text-subtle">Tracked</h2>
        <span className="font-mono text-[11px] text-muted">{list.length === 1 ? "1 repository" : `${list.length} repositories`}</span>
      </div>
      {list.length === 0 && <p className="rounded-xl border border-dashed border-separator p-6 text-sm text-subtle">Nothing tracked yet. Find a repository above and press Track.</p>}
      <ul className={list.length ? listBox : "hidden"}>
        {list.map((r) => (
          <RepoRow key={r.id} id={r.id} name={r.name} isPrivate={r.private} showName={r.showName} />
        ))}
      </ul>
    </div>
  );
}
