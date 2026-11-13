import { describe, expect, it, vi } from "vitest";

const PUB = "a".repeat(24);
const DRAFT = "b".repeat(24);
const admin = vi.fn(async () => false);
vi.mock("@/lib/admin/require-admin", () => ({ isAdmin: () => admin() }));
vi.mock("@/lib/content/get-content", () => ({ getPublishedContent: async () => ({}) }));
vi.mock("@/lib/images/refs", () => ({ imageIdsIn: () => new Set([PUB]) }));
vi.mock("@/lib/images/runtime", () => ({ getImagesDb: () => Promise.resolve({}) }));
vi.mock("@/lib/images/store", () => ({
  readImage: async (_db: unknown, id: string, v: string) => ([PUB, DRAFT].includes(id) ? Buffer.from(`${id}-${v}`) : null),
}));

const get = async (id: string, qs = "") => {
  const { GET } = await import("./route");
  return GET(new Request(`https://site.dev/media/${id}${qs}`), { params: Promise.resolve({ id }) });
};

describe("GET /media/[id]", () => {
  it("serves published images publicly with immutable caching", async () => {
    const res = await get(PUB, "?s=thumb");
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(`${PUB}-thumb`);
    expect(res.headers.get("content-type")).toBe("image/webp");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("cache-control")).toContain("immutable");
  });
  it("hides draft-only images from visitors (404) but serves them to the admin uncached", async () => {
    expect((await get(DRAFT)).status).toBe(404);
    admin.mockResolvedValueOnce(true);
    const res = await get(DRAFT);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });
  it("404 for malformed and unknown ids", async () => {
    expect((await get("../../etc")).status).toBe(404);
    admin.mockResolvedValueOnce(true);
    expect((await get("c".repeat(24))).status).toBe(404);
  });
});
