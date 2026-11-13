import { describe, expect, it, vi } from "vitest";

const store = { getDraft: vi.fn(), saveDraft: vi.fn(), publish: vi.fn(), version: vi.fn() };
vi.mock("@/lib/admin/require-admin", () => ({
  requireAdmin: vi.fn(async () => {
    throw new Error("forbidden");
  }),
}));
vi.mock("@/lib/content/runtime", () => ({ getContentStore: async () => store }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), unstable_cache: (f: unknown) => f }));
vi.mock("next/headers", () => ({ draftMode: async () => ({ isEnabled: false }) }));

describe("admin actions without a session", () => {
  it("all reject before touching storage", async () => {
    const a = await import("./actions");
    await expect(a.saveDraft({}, 0)).rejects.toThrow("forbidden");
    await expect(a.publish("")).rejects.toThrow("forbidden");
    await expect(a.rollback("x")).rejects.toThrow("forbidden");
    await expect(a.cleanupImages()).rejects.toThrow("forbidden");
    for (const fn of Object.values(store)) expect(fn).not.toHaveBeenCalled();
  });
});
