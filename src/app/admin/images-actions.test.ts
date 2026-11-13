import { describe, expect, it, vi } from "vitest";
import { seed } from "@/content/seed";

const withCover = structuredClone(seed);
withCover.projects.items[0].cover = { id: "a".repeat(24), w: 1, h: 1, alt: { en: "", ja: "" } };
const store = {
  getDraft: vi.fn(async () => ({ data: withCover, rev: 3 })),
  publish: vi.fn(async () => ({})),
  versions: vi.fn(async () => [{ id: "v1" }]),
  version: vi.fn(async () => seed),
};
const images = { existing: new Set<string>(), deleted: [] as string[] };
vi.mock("@/lib/admin/require-admin", () => ({ requireAdmin: async () => ({ provider: "github", id: "1" }) }));
vi.mock("@/lib/content/runtime", () => ({ getContentStore: async () => store }));
vi.mock("@/lib/images/runtime", () => ({ getImagesDb: () => Promise.resolve({}) }));
vi.mock("@/lib/images/store", () => ({
  existingImageIds: async (_: unknown, ids: string[]) => new Set(ids.filter((i) => images.existing.has(i))),
  listImages: async () => [
    { id: "a".repeat(24), uploadedAt: new Date(0) },
    { id: "d".repeat(24), uploadedAt: new Date(0) },
    { id: "e".repeat(24), uploadedAt: new Date() },
  ],
  deleteImages: async (_: unknown, ids: string[]) => void images.deleted.push(...ids),
}));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), unstable_cache: (f: unknown) => f }));
vi.mock("next/headers", () => ({ draftMode: async () => ({ isEnabled: false }) }));

describe("images in admin actions", () => {
  it("publish refuses when a referenced image is missing", async () => {
    const { publish } = await import("./actions");
    const r = await publish("");
    expect(r.ok).toBe(false);
    expect(store.publish).not.toHaveBeenCalled();
    images.existing.add("a".repeat(24));
    expect((await publish("")).ok).toBe(true);
  });
  it("cleanup deletes only old images no draft or version references", async () => {
    const { cleanupImages } = await import("./actions");
    expect(await cleanupImages()).toEqual({ ok: true, data: { deleted: 1 } });
    expect(images.deleted).toEqual(["d".repeat(24)]);
  });
});
