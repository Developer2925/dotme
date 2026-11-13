import { describe, expect, it, vi } from "vitest";
import { lookupRepo, repoStats } from "./github";

const OWNER_ID = "1001";
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const opts = (f: unknown) => ({ token: "t", ownerId: OWNER_ID, f: f as typeof fetch });

describe("lookupRepo", () => {
  it("rejects bad names without calling GitHub", async () => {
    const f = vi.fn();
    for (const n of ["", ".", "..", "a/b", "x".repeat(101), "a b", "../users"]) expect((await lookupRepo(n, opts(f))).ok, n).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });
  it("accepts a repo owned by the configured id", async () => {
    const f = vi.fn(async () => json(200, { id: 7, name: "dotme", private: true, owner: { id: 1001 } }));
    expect(await lookupRepo("dotme", opts(f))).toEqual({ ok: true, repo: { id: 7, name: "dotme", private: true } });
    expect(String((f.mock.calls[0] as unknown[])[0])).toBe("https://api.github.com/repos/Developer2925/dotme");
  });
  it("rejects another owner, 404 and errors", async () => {
    expect(await lookupRepo("x", opts(async () => json(200, { id: 1, name: "x", owner: { id: 2 } })))).toEqual({ ok: false, error: "wrong-owner" });
    expect(await lookupRepo("x", opts(async () => json(404, {})))).toEqual({ ok: false, error: "not-found" });
    expect(await lookupRepo("x", opts(async () => json(500, {})))).toEqual({ ok: false, error: "github-error" });
    expect(await lookupRepo("x", opts(async () => Promise.reject(new Error("net"))))).toEqual({ ok: false, error: "github-error" });
  });
});

describe("repoStats", () => {
  const route = (map: Record<string, Response>) => vi.fn(async (u: string) => map[new URL(u).pathname] ?? json(404, {}));
  it("sums weekly commits and picks the top 3 languages", async () => {
    const f = route({
      "/repositories/7": json(200, { id: 7, name: "dotme", private: false, pushed_at: "2026-11-12T00:00:00Z", owner: { id: 1001 } }),
      "/repositories/7/stats/commit_activity": json(200, [{ total: 3 }, { total: 4 }]),
      "/repositories/7/languages": json(200, { TypeScript: 900, CSS: 50, JavaScript: 100, Shell: 1 }),
    });
    expect(await repoStats(7, opts(f))).toEqual({
      id: 7,
      name: "dotme",
      private: false,
      pushedAt: "2026-11-12T00:00:00Z",
      commitsYear: 7,
      languages: ["TypeScript", "JavaScript", "CSS"],
    });
  });
  it("returns null commits while GitHub computes stats (202)", async () => {
    const f = route({
      "/repositories/7": json(200, { id: 7, name: "r", owner: { id: 1001 } }),
      "/repositories/7/stats/commit_activity": new Response(null, { status: 202 }),
      "/repositories/7/languages": json(200, {}),
    });
    expect((await repoStats(7, opts(f)))?.commitsYear).toBeNull();
  });
  it("drops a repo transferred to another owner", async () => {
    const f = route({ "/repositories/7": json(200, { id: 7, name: "r", owner: { id: 5 } }) });
    expect(await repoStats(7, opts(f))).toBeNull();
  });
});
