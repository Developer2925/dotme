import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";

const admin = vi.fn(async () => ({ provider: "github", id: "1" }));
const saved: unknown[] = [];
vi.mock("@/lib/admin/require-admin", () => ({ requireAdmin: () => admin() }));
vi.mock("@/lib/images/runtime", () => ({ getImagesDb: () => Promise.resolve({}) }));
vi.mock("@/lib/images/store", () => ({ saveImage: async (_db: unknown, img: unknown) => (saved.push(img), "c".repeat(24)) }));

const png = () => sharp({ create: { width: 40, height: 20, channels: 3, background: "#123456" } }).png().toBuffer();
const req = async (body: BodyInit | null, headers: Record<string, string> = {}) => {
  const { POST } = await import("./route");
  return POST(new Request("https://site.dev/admin/upload", { method: "POST", body, headers: { origin: "https://site.dev", host: "site.dev", ...headers } }));
};
const form = (...files: Blob[]) => {
  const f = new FormData();
  for (const b of files) f.append("file", b, "shot.png");
  return f;
};

beforeEach(() => {
  saved.length = 0;
  admin.mockImplementation(async () => ({ provider: "github", id: "1" }));
});

describe("POST /admin/upload", () => {
  it("stores a processed image and returns its id and size", async () => {
    const res = await req(form(new Blob([new Uint8Array(await png())])));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ id: "c".repeat(24), w: 40, h: 20 });
    expect(saved).toHaveLength(1);
  });
  it("403 without a session", async () => {
    admin.mockImplementation(async () => {
      throw new Error("forbidden");
    });
    expect((await req(form(new Blob([new Uint8Array(await png())])))).status).toBe(403);
    expect(saved).toHaveLength(0);
  });
  it("403 for a missing or foreign Origin", async () => {
    expect((await req(form(new Blob([new Uint8Array(await png())])), { origin: "https://evil.dev" })).status).toBe(403);
    const { POST } = await import("./route");
    const noOrigin = await POST(
      new Request("https://site.dev/admin/upload", { method: "POST", body: form(new Blob([new Uint8Array(await png())])), headers: { host: "site.dev" } }),
    );
    expect(noOrigin.status).toBe(403);
  });
  it("413 when the declared or actual size is over the limit", async () => {
    expect((await req(form(new Blob([new Uint8Array(await png())])), { "content-length": String(9 * 1024 * 1024) })).status).toBe(413);
    expect((await req(form(new Blob([new Uint8Array(9 * 1024 * 1024)])))).status).toBe(413);
  });
  it("415 for non-multipart, non-images and SVG", async () => {
    expect((await req("{}", { "content-type": "application/json" })).status).toBe(415);
    expect((await req(form(new Blob(["<svg xmlns='http://www.w3.org/2000/svg'/>"])))).status).toBe(415);
    expect((await req(form(new Blob(["hello"])))).status).toBe(415);
    expect(saved).toHaveLength(0);
  });
  it("400 for zero or two files", async () => {
    expect((await req(form())).status).toBe(400);
    expect((await req(form(new Blob([new Uint8Array(await png())]), new Blob([new Uint8Array(await png())])))).status).toBe(400);
  });
});
