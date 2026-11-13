import { requireAdminPage } from "@/lib/admin/require-admin";
import { listOwnedRepos } from "@/lib/repos/github";
import { getRepoStore } from "@/lib/repos/store";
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
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Tracked repositories</h1>
      <p className="text-sm text-muted">Only repositories owned by Developer2925. Stats refresh hourly and show under GitHub activity.</p>
      {!ready && <p className="text-sm text-warning">Set GITHUB_TOKEN and ADMIN_GITHUB_ID to track repositories.</p>}
      <AddRepoForm suggestions={suggestions} />
      <ul className="space-y-2">
        {list.map((r) => (
          <RepoRow key={r.id} id={r.id} name={r.name} isPrivate={r.private} showName={r.showName} />
        ))}
      </ul>
    </div>
  );
}
