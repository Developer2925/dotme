import { describe, expect, it, vi } from "vitest";
import { seed } from "@/content/seed";

const store = {
  getDraft: vi.fn(async () => ({ data: seed, rev: 4 })),
  saveDraft: vi.fn(async (): Promise<{ ok: true; rev: number }> => ({ ok: true, rev: 5 })),
  publish: vi.fn(async () => ({ id: "x", publishedAt: new Date(), by: "google", note: "" })),
  version: vi.fn(async () => null),
};
vi.mock("@/lib/admin/require-admin", () => ({ requireAdmin: async () => ({ provider: "google", id: "1" }) }));
vi.mock("@/lib/content/runtime", () => ({ getContentStore: async () => store }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), unstable_cache: (f: unknown) => f }));
vi.mock("next/headers", () => ({ draftMode: async () => ({ isEnabled: false }) }));

describe("rollback", () => {
  it("restores the built-in content", async () => {
    const { rollback } = await import("./actions");
    expect(await rollback("builtin")).toEqual({ ok: true, data: null });
    expect(store.saveDraft).toHaveBeenCalledWith(seed, 4);
    expect(store.publish).toHaveBeenCalledWith("google", "Restore built-in content");
  });
  it("rejects unknown ids without writing", async () => {
    store.saveDraft.mockClear();
    const { rollback } = await import("./actions");
    expect((await rollback("../x")).ok).toBe(false);
    expect((await rollback("00000000-0000-0000-0000-000000000000")).ok).toBe(false);
    expect(store.saveDraft).not.toHaveBeenCalled();
  });
});
