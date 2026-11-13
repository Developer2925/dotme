export const OWNER = "Developer2925";
const NAME = /^[A-Za-z0-9._-]{1,100}$/;

type Opts = { token: string; ownerId: string; f?: typeof fetch };
export type RepoRef = { id: number; name: string; private: boolean };
export type RepoStats = RepoRef & { pushedAt: string | null; commitsYear: number | null; languages: string[] };

// only ever calls api.github.com; callers cache the combined result
const call = (path: string, { token, f = fetch }: Opts) =>
  f(`https://api.github.com${path}`, {
    cache: "no-store",
    headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", Authorization: `Bearer ${token}`, "User-Agent": "portfolio-site" },
    signal: AbortSignal.timeout(8_000),
  });

const ownedBy = (j: { owner?: { id?: unknown } } | null, ownerId: string) => String(j?.owner?.id) === ownerId;

type LookupError = "invalid-name" | "not-found" | "wrong-owner" | "github-error";

/** Accepts only repositories owned by the configured Developer2925 id. */
export async function lookupRepo(name: string, opts: Opts): Promise<{ ok: true; repo: RepoRef } | { ok: false; error: LookupError }> {
  if (!NAME.test(name) || name === "." || name === "..") return { ok: false, error: "invalid-name" };
  const res = await call(`/repos/${OWNER}/${name}`, opts).catch(() => null);
  if (!res) return { ok: false, error: "github-error" };
  if (res.status === 404) return { ok: false, error: "not-found" };
  if (!res.ok) return { ok: false, error: "github-error" };
  const j = await res.json();
  if (!ownedBy(j, opts.ownerId)) return { ok: false, error: "wrong-owner" };
  return { ok: true, repo: { id: Number(j.id), name: String(j.name), private: j.private === true } };
}

/** Looked up by numeric id, so renames keep working; a transferred repo returns null. */
export async function repoStats(id: number, opts: Opts): Promise<RepoStats | null> {
  const res = await call(`/repositories/${id}`, opts).catch(() => null);
  if (!res?.ok) return null;
  const j = await res.json();
  if (!ownedBy(j, opts.ownerId)) return null;
  const [act, langs] = await Promise.all([
    call(`/repositories/${id}/stats/commit_activity`, opts).catch(() => null),
    call(`/repositories/${id}/languages`, opts).catch(() => null),
  ]);
  const weeks = act?.status === 200 ? await act.json() : null; // 202 = GitHub is still computing
  const commitsYear = Array.isArray(weeks) ? weeks.reduce((n: number, w: { total?: unknown }) => n + (Number(w?.total) || 0), 0) : null;
  const l: Record<string, unknown> = langs?.ok ? await langs.json() : {};
  const languages = Object.entries(l)
    .filter((e): e is [string, number] => typeof e[1] === "number")
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k]) => k);
  return { id, name: String(j.name), private: j.private === true, pushedAt: typeof j.pushed_at === "string" ? j.pushed_at : null, commitsYear, languages };
}

export type OwnedRepo = RepoRef & { description: string | null; pushedAt: string | null };
const MAX_PAGES = 3; // 300 repos is plenty for suggestions

/** Repos the token can see that Developer2925 owns, newest push first. For admin suggestions only. */
export async function listOwnedRepos(opts: Opts): Promise<OwnedRepo[]> {
  const out: OwnedRepo[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await call(`/user/repos?affiliation=owner&sort=pushed&per_page=100&page=${page}`, opts).catch(() => null);
    const list: unknown = res?.ok ? await res.json() : null;
    if (!Array.isArray(list)) break;
    for (const j of list)
      if (ownedBy(j, opts.ownerId))
        out.push({
          id: Number(j.id),
          name: String(j.name),
          private: j.private === true,
          description: typeof j.description === "string" ? j.description.slice(0, 200) : null,
          pushedAt: typeof j.pushed_at === "string" ? j.pushed_at : null,
        });
    if (list.length < 100) break;
  }
  return out.sort((a, b) => (b.pushedAt ?? "").localeCompare(a.pushedAt ?? ""));
}
