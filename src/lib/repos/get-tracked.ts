import { unstable_cache } from "next/cache";
import { repoStats } from "./github";
import { getRepoStore } from "./store";

export const REPOS_TAG = "repos";
export type PublicRepo = { id: number; name: string | null; commitsYear: number | null; pushedAt: string | null; languages: string[] };

/** Hourly. Never throws: GitHub or database failures just hide the cards. */
export const getTrackedRepos = unstable_cache(
  async (): Promise<PublicRepo[]> => {
    try {
      const token = process.env.GITHUB_TOKEN;
      const ownerId = process.env.ADMIN_GITHUB_ID;
      const store = await getRepoStore();
      if (!token || !ownerId || !store) return [];
      const tracked = await store.list();
      const stats = await Promise.all(tracked.map((t) => repoStats(t.id, { token, ownerId })));
      return tracked.flatMap((t, i) => {
        const s = stats[i];
        // private repos show their name only when the owner opted in
        return s ? [{ id: t.id, name: !s.private || t.showName ? s.name : null, commitsYear: s.commitsYear, pushedAt: s.pushedAt, languages: s.languages }] : [];
      });
    } catch (e) {
      console.error("repos: stats failed", e);
      return [];
    }
  },
  ["tracked-repos"],
  { tags: [REPOS_TAG], revalidate: 3600 },
);
