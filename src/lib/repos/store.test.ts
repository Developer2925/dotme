import { describe, expect, it } from "vitest";
import { createMemoryRepoStore } from "./store";

describe("repo store", () => {
  it("adds once, hides private names by default, toggles, removes", async () => {
    const s = createMemoryRepoStore();
    await s.add({ id: 7, name: "dotme", private: true });
    await s.add({ id: 7, name: "dotme", private: true });
    await s.add({ id: 8, name: "open", private: false });
    expect(await s.list()).toMatchObject([
      { id: 7, name: "dotme", private: true, showName: false },
      { id: 8, showName: true },
    ]);
    await s.setShowName(7, true);
    expect((await s.list())[0].showName).toBe(true);
    await s.remove(7);
    expect((await s.list()).map((r) => r.id)).toEqual([8]);
  });
});
