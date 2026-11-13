# Project Images Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Owner rule: agents only with explicit permission; default is inline execution.

**Goal:** Upload project screenshots in the manager (cover + gallery of up to 8), re-encoded to WebP and stored in MongoDB GridFS, shown in the projects carousel and on case-study pages.

**Architecture:** `POST /admin/upload` (admin-only, same-origin, 8 MB cap) runs `processImage()` (sharp: real decode, 40 MP cap, rotate, strip metadata, 1600/480 px WebP) and saves both variants to GridFS bucket `images`. Projects reference images by 24-hex id with EN/JA alt. `GET /media/[id]` serves published images publicly (immutable cache) and draft-only images to the admin only. Publish verifies referenced ids exist; a cleanup action deletes orphans older than 24 h.

**Tech Stack:** Next 15.5.29, mongodb 7 (`GridFSBucket`), sharp 0.35.5 (pinned), zod 4, HeroUI 3.2.7, Vitest 5.

**Spec:** `docs/superpowers/specs/2026-11-13-project-images-design.md`

**Migration note:** content already in Atlas has no `cover`/`gallery`. The schema gives them defaults (`null`, `[]`), and every reader (public `usable()`, the admin page) must use the **parsed** data, never the raw document.

**Run:** `npm test`, `npx tsc --noEmit`, `npm run lint`; build only with `next dev` stopped.

---

## File map

| File | Responsibility |
|---|---|
| `package.json` (mod) | `sharp` pinned `0.35.5` |
| `src/middleware.ts` (mod) | skip `/media` |
| `src/lib/images/process.ts` (new) | `processImage(buf)` → `{ full, thumb, w, h }` or throws `ImageError` |
| `src/lib/images/store.ts` (new) | GridFS: `saveImage`, `readImage`, `existingImageIds`, `listImages`, `deleteImages`, `ensureImageIndexes` |
| `src/lib/images/runtime.ts` (new) | `getImagesDb()` (cached, indexes ensured) |
| `src/lib/images/refs.ts` (new) | `imageIdsIn(content)`, `orphanIds(...)` pure helpers |
| `src/lib/content/schema.ts` (mod) | `imageRef`, project `cover`/`gallery` with defaults, duplicate check |
| `src/content/seed.ts` (mod) | `cover: null, gallery: []` |
| `src/app/admin/upload/route.ts` (new) | upload route |
| `src/app/media/[id]/route.ts` (new) | serve images |
| `src/app/admin/actions.ts` (mod) | publish verifies ids; `cleanupImages()` |
| `src/app/admin/(app)/page.tsx` (mod) | use parsed draft/published |
| `src/app/admin/(app)/editor/images.tsx` (new) | `ImageSlot`, `GalleryEditor`, uploader |
| `src/app/admin/(app)/editor/sections.tsx` (mod) | cover + gallery in `ProjectsEditor` |
| `src/app/admin/(app)/versions/*` (mod) | cleanup button |
| `src/components/ui/project-orbit-carousel.tsx` (mod) | `thumb`/`photo` on `OrbitItem`, photo CSS |
| `src/app/[locale]/page.tsx` (mod) | cover → carousel items |
| `src/app/[locale]/projects/[slug]/page.tsx` + `src/components/gallery.tsx` (new) | cover header, gallery grid, `<dialog>` viewer |

---

### Task 1: Pin sharp, route `/media` past the locale middleware

- [ ] **Step 1:** `npm i -E sharp@0.35.5` → `package.json` shows `"sharp": "0.35.5"`; `npm audit` → 0.
- [ ] **Step 2: Failing test** — add to `src/middleware.test.ts` inside "skips admin, auth and api":

```ts
    expect(matches("/media/0123456789abcdef01234567")).toBe(false);
```

Run `npx vitest run src/middleware.test.ts` → FAIL.
- [ ] **Step 3:** `src/middleware.ts` matcher:

```ts
  matcher: ["/((?!_next|api|admin(?:/|$)|media(?:/|$)|.*\\..*).*)"],
```

- [ ] **Step 4:** test → PASS. **Commit** `chore: pin sharp; skip /media in locale middleware`

### Task 2: `processImage`

**Files:** Create `src/lib/images/process.ts`, `src/lib/images/process.test.ts`.

- [ ] **Step 1: Failing test**

```ts
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { ImageError, LIMITS, processImage } from "./process";

const solid = (width: number, height: number) => sharp({ create: { width, height, channels: 3, background: "#f26a4b" } });

describe("processImage", () => {
  it("re-encodes PNG, JPEG and WebP to bounded WebP", async () => {
    for (const fmt of ["png", "jpeg", "webp"] as const) {
      const input = await solid(3000, 2000)[fmt]().toBuffer();
      const out = await processImage(input);
      expect((await sharp(out.full).metadata()).format).toBe("webp");
      expect([out.w, out.h]).toEqual([1600, 1067]);
      const t = await sharp(out.thumb).metadata();
      expect([t.format, Math.max(t.width!, t.height!)]).toEqual(["webp", 480]);
    }
  });
  it("never enlarges small images", async () => {
    const out = await processImage(await solid(400, 300).png().toBuffer());
    expect([out.w, out.h]).toEqual([400, 300]);
  });
  it("strips metadata (EXIF incl. GPS)", async () => {
    const input = await solid(800, 600).jpeg().withExif({ IFD0: { Make: "PhoneCo" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "35/1 10/1 0/1" } }).toBuffer();
    expect((await sharp(input).metadata()).exif).toBeDefined();
    const out = await processImage(input);
    expect((await sharp(out.full).metadata()).exif).toBeUndefined();
    expect((await sharp(out.thumb).metadata()).exif).toBeUndefined();
  });
  it("applies EXIF orientation", async () => {
    const input = await solid(800, 400).jpeg().withMetadata({ orientation: 6 }).toBuffer(); // rotate 90°
    const out = await processImage(input);
    expect([out.w, out.h]).toEqual([400, 800]);
  });
  it("rejects SVG, GIF, HTML and garbage", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>');
    const gif = await solid(10, 10).gif().toBuffer();
    for (const bad of [svg, gif, Buffer.from("<html><body>hi</body></html>"), Buffer.from([1, 2, 3, 4])])
      await expect(processImage(bad)).rejects.toBeInstanceOf(ImageError);
  });
  it("rejects images above the pixel cap", async () => {
    const big = await solid(8000, 6000).png({ compressionLevel: 1 }).toBuffer(); // 48 MP
    expect(8000 * 6000).toBeGreaterThan(LIMITS.pixels);
    await expect(processImage(big)).rejects.toBeInstanceOf(ImageError);
  }, 20_000);
});
```

- [ ] **Step 2:** run → FAIL (module missing).
- [ ] **Step 3: Implement**

```ts
import sharp from "sharp";

export const LIMITS = { bytes: 8 * 1024 * 1024, pixels: 40_000_000, full: 1600, thumb: 480 } as const;
const FORMATS = new Set(["jpeg", "png", "webp"]);

export class ImageError extends Error {}
export type ProcessedImage = { full: Buffer; thumb: Buffer; w: number; h: number };

/**
 * Untrusted bytes → two clean WebP files. The browser's type and name are never trusted: the format comes from
 * decoding, anything but JPEG/PNG/WebP is refused, and re-encoding drops all metadata (EXIF, GPS, ICC text, XMP).
 */
export async function processImage(input: Buffer): Promise<ProcessedImage> {
  if (input.byteLength === 0 || input.byteLength > LIMITS.bytes) throw new ImageError("size");
  let meta: sharp.Metadata;
  try {
    meta = await sharp(input, { limitInputPixels: LIMITS.pixels }).metadata();
  } catch {
    throw new ImageError("decode");
  }
  if (!meta.format || !FORMATS.has(meta.format)) throw new ImageError("format");
  if (!meta.width || !meta.height || meta.width * meta.height > LIMITS.pixels) throw new ImageError("pixels");
  try {
    const base = () => sharp(input, { limitInputPixels: LIMITS.pixels, failOn: "error" }).rotate();
    const box = (n: number) => ({ width: n, height: n, fit: "inside" as const, withoutEnlargement: true });
    const full = await base().resize(box(LIMITS.full)).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
    const thumb = await base().resize(box(LIMITS.thumb)).webp({ quality: 78 }).toBuffer();
    return { full: full.data, thumb, w: full.info.width, h: full.info.height };
  } catch {
    throw new ImageError("decode");
  }
}
```

- [ ] **Step 4:** run → PASS. **Commit** `feat(images): re-encode uploads to clean WebP`

### Task 3: GridFS store + runtime

**Files:** Create `src/lib/images/store.ts`, `src/lib/images/runtime.ts`, `src/lib/images/store.test.ts`.

- [ ] **Step 1: Test (Atlas-gated, like the contact tests)**

```ts
import { MongoClient } from "mongodb";
import { afterAll, describe, expect, it } from "vitest";
import { deleteImages, ensureImageIndexes, existingImageIds, listImages, readImage, saveImage } from "./store";

const uri = process.env.MONGODB_TEST_URI;
const dbName = `images_test_${Date.now()}`;
let client: MongoClient | undefined;
afterAll(async () => {
  if (client) {
    await client.db(dbName).dropDatabase();
    await client.close();
  }
});

describe.skipIf(!uri)("image store (mongo)", () => {
  it("saves, reads, lists and deletes both variants", async () => {
    client = await new MongoClient(uri!).connect();
    const db = client.db(dbName);
    await ensureImageIndexes(db);
    const id = await saveImage(db, { full: Buffer.from("FULL"), thumb: Buffer.from("TH"), w: 10, h: 5 });
    expect(id).toMatch(/^[0-9a-f]{24}$/);
    expect((await readImage(db, id, "full"))?.toString()).toBe("FULL");
    expect((await readImage(db, id, "thumb"))?.toString()).toBe("TH");
    expect(await readImage(db, "0".repeat(24), "full")).toBeNull();
    expect(await existingImageIds(db, [id, "f".repeat(24)])).toEqual(new Set([id]));
    expect((await listImages(db)).map((i) => [i.id, i.w, i.h])).toEqual([[id, 10, 5]]);
    await deleteImages(db, [id]);
    expect(await readImage(db, id, "full")).toBeNull();
    expect(await db.collection("images.files").countDocuments()).toBe(0);
  }, 30_000);
});
```

- [ ] **Step 2: Implement `store.ts`**

```ts
import { GridFSBucket, ObjectId, type Db } from "mongodb";
import type { ProcessedImage } from "./process";

export type Variant = "full" | "thumb";
export type StoredImage = { id: string; w: number; h: number; bytes: number; uploadedAt: Date };
type Meta = { imageId: string; variant: Variant; w: number; h: number };

const bucket = (db: Db) => new GridFSBucket(db, { bucketName: "images" });
const files = (db: Db) => db.collection<{ _id: ObjectId; length: number; uploadDate: Date; metadata: Meta }>("images.files");

export async function ensureImageIndexes(db: Db) {
  await files(db).createIndex({ "metadata.imageId": 1, "metadata.variant": 1 });
}

/** Both variants share one logical id. */
export async function saveImage(db: Db, img: ProcessedImage): Promise<string> {
  const id = new ObjectId().toHexString();
  for (const [variant, data] of [["full", img.full], ["thumb", img.thumb]] as const) {
    const metadata: Meta = { imageId: id, variant, w: img.w, h: img.h };
    await new Promise<void>((resolve, reject) =>
      bucket(db).openUploadStream(`${id}-${variant}.webp`, { metadata }).on("finish", () => resolve()).on("error", reject).end(data),
    );
  }
  return id;
}

export async function readImage(db: Db, id: string, variant: Variant): Promise<Buffer | null> {
  const f = await files(db).findOne({ "metadata.imageId": id, "metadata.variant": variant });
  if (!f) return null;
  const chunks: Buffer[] = [];
  for await (const c of bucket(db).openDownloadStream(f._id)) chunks.push(c as Buffer);
  return Buffer.concat(chunks);
}

export async function existingImageIds(db: Db, ids: string[]): Promise<Set<string>> {
  const found = await files(db).find({ "metadata.imageId": { $in: ids }, "metadata.variant": "full" }, { projection: { metadata: 1 } }).toArray();
  return new Set(found.map((f) => f.metadata.imageId));
}

export async function listImages(db: Db): Promise<StoredImage[]> {
  const list = await files(db).find({ "metadata.variant": "full" }).sort({ uploadDate: 1 }).toArray();
  return list.map((f) => ({ id: f.metadata.imageId, w: f.metadata.w, h: f.metadata.h, bytes: f.length, uploadedAt: f.uploadDate }));
}

export async function deleteImages(db: Db, ids: string[]) {
  const list = await files(db).find({ "metadata.imageId": { $in: ids } }, { projection: { _id: 1 } }).toArray();
  for (const f of list) await bucket(db).delete(f._id);
}
```

- [ ] **Step 3: `runtime.ts`**

```ts
import type { Db } from "mongodb";
import { getDb } from "@/lib/mongo";
import { ensureImageIndexes } from "./store";

const g = globalThis as { __imagesDb?: Promise<Db> };

/** The image database with its index ensured once; null when MONGODB_URI is unset (uploads answer 503). */
export function getImagesDb(): Promise<Db> | null {
  const db = getDb();
  if (!db) return null;
  g.__imagesDb ??= db.then(async (d) => (await ensureImageIndexes(d), d)).catch((e) => {
    g.__imagesDb = undefined;
    throw e;
  });
  return g.__imagesDb;
}
```

- [ ] **Step 4:** `npx tsc --noEmit`; integration run in Task 10. **Commit** `feat(images): GridFS store`

### Task 4: Content model

**Files:** Modify `src/lib/content/schema.ts`, `src/content/seed.ts`, `src/lib/content/schema.test.ts`. Create `src/lib/images/refs.ts`, `src/lib/images/refs.test.ts`.

- [ ] **Step 1: Failing tests** — append to `schema.test.ts`:

```ts
describe("project images", () => {
  const ref = (id: string) => ({ id, w: 1600, h: 1000, alt: { en: "Dashboard", ja: "" } });
  it("old content without cover/gallery still parses (defaults)", () => {
    const old = structuredClone(seed) as unknown as { projects: { items: Record<string, unknown>[] } };
    for (const p of old.projects.items) {
      delete p.cover;
      delete p.gallery;
    }
    const r = publishableContent.safeParse(old);
    expect(r.success).toBe(true);
    expect(r.data!.projects.items[0].cover).toBeNull();
    expect(r.data!.projects.items[0].gallery).toEqual([]);
  });
  it("accepts a cover and up to 8 gallery images; rejects bad ids and a 9th", () => {
    const c = clone();
    c.projects.items[0].cover = ref("a".repeat(24));
    c.projects.items[0].gallery = Array.from({ length: 8 }, (_, i) => ref(i.toString(16).repeat(24)));
    expect(draftContent.safeParse(c).success).toBe(true);
    c.projects.items[0].gallery.push(ref("9".repeat(24)));
    expect(draftContent.safeParse(c).success).toBe(false);
    const d = clone();
    d.projects.items[0].cover = ref("../etc/passwd");
    expect(draftContent.safeParse(d).success).toBe(false);
  });
  it("the same image twice in one project blocks publish", () => {
    const c = clone();
    c.projects.items[0].cover = ref("b".repeat(24));
    c.projects.items[0].gallery = [ref("b".repeat(24))];
    expect(draftContent.safeParse(c).success).toBe(true);
    expect(publishableContent.safeParse(c).success).toBe(false);
  });
});
```

`refs.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { seed } from "@/content/seed";
import { imageIdsIn, orphanIds } from "./refs";

describe("image refs", () => {
  it("collects cover and gallery ids", () => {
    const c = structuredClone(seed);
    c.projects.items[0].cover = { id: "a".repeat(24), w: 1, h: 1, alt: { en: "", ja: "" } };
    c.projects.items[1].gallery = [{ id: "b".repeat(24), w: 1, h: 1, alt: { en: "", ja: "" } }];
    expect(imageIdsIn(c)).toEqual(new Set(["a".repeat(24), "b".repeat(24)]));
    expect(imageIdsIn(seed).size).toBe(0);
  });
  it("orphans are unreferenced and older than the grace period", () => {
    const now = new Date("2026-11-13T12:00:00Z");
    const day = 86_400_000;
    const stored = [
      { id: "old-unused", uploadedAt: new Date(now.getTime() - 2 * day) },
      { id: "new-unused", uploadedAt: new Date(now.getTime() - 60_000) },
      { id: "old-used", uploadedAt: new Date(now.getTime() - 9 * day) },
    ];
    expect(orphanIds(stored, new Set(["old-used"]), now, day)).toEqual(["old-unused"]);
  });
});
```

- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Schema** — in `schema.ts` before `project`:

```ts
export const imageRef = z.strictObject({
  id: z.string().regex(/^[0-9a-f]{24}$/),
  w: z.number().int().min(1).max(1600),
  h: z.number().int().min(1).max(1600),
  alt: z.strictObject({ en: text(140), ja: text(140) }),
});
```

In `project` add (defaults keep content saved before this change valid):

```ts
  cover: imageRef.nullable().default(null),
  gallery: z.array(imageRef).max(8).default([]),
```

Export `export type ImageRef = z.output<typeof imageRef>;`. In `publishableContent.superRefine` add:

```ts
  for (const p of c.projects.items) {
    const ids = [p.cover?.id, ...p.gallery.map((g) => g.id)].filter((x): x is string => !!x);
    for (const d of dupes(ids)) ctx.addIssue({ code: "custom", path: ["projects"], message: `${p.title}: image ${d} used twice` });
  }
```

`seed.ts` projects mapping: `({ ...p, lines: [...], stack: [...p.stack], cover: null, gallery: [], custom: [] })`.
- [ ] **Step 4: `refs.ts`**

```ts
import type { SiteContent } from "@/lib/content/schema";

export const imageIdsIn = (c: SiteContent) =>
  new Set(c.projects.items.flatMap((p) => [...(p.cover ? [p.cover.id] : []), ...p.gallery.map((g) => g.id)]));

/** Stored images nobody references, uploaded longer ago than `graceMs` (an upload in progress is never collected). */
export const orphanIds = (stored: { id: string; uploadedAt: Date }[], referenced: Set<string>, now: Date, graceMs: number) =>
  stored.filter((s) => !referenced.has(s.id) && now.getTime() - s.uploadedAt.getTime() > graceMs).map((s) => s.id);
```

- [ ] **Step 5: Use parsed data in the admin page** — `src/app/admin/(app)/page.tsx`:

```tsx
  const published = usable(await store.latest()) ?? seed;
  const stored = await store.getDraft();
  const parsed = stored && draftContent.safeParse(stored.data);
  let draft = parsed?.success ? { data: parsed.data, rev: stored!.rev } : null;
  if (!draft) {
    // first visit, or a draft from an older schema: start from what is live
    const r = await store.saveDraft(published, stored?.rev ?? 0);
    draft = { data: published, rev: r.ok ? r.rev : (stored?.rev ?? 0) };
  }
```

(import `usable` from `@/lib/content/get-content`).
- [ ] **Step 6:** `npm test && npx tsc --noEmit` → PASS (fix the editor's `create()` for new projects: add `cover: null, gallery: []`). **Commit** `feat(content): project cover and gallery refs`

### Task 5: Upload route

**Files:** Create `src/app/admin/upload/route.ts`, `src/app/admin/upload/route.test.ts`.

- [ ] **Step 1: Failing test**

```ts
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
    const res = await req(form(new Blob([await png()])));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ id: "c".repeat(24), w: 40, h: 20 });
    expect(saved).toHaveLength(1);
  });
  it("403 without a session, before reading the body", async () => {
    admin.mockImplementation(async () => {
      throw new Error("forbidden");
    });
    expect((await req(form(new Blob([await png()])))).status).toBe(403);
    expect(saved).toHaveLength(0);
  });
  it("403 for a missing or foreign Origin", async () => {
    expect((await req(form(new Blob([await png()])), { origin: "https://evil.dev" })).status).toBe(403);
    const { POST } = await import("./route");
    const noOrigin = await POST(new Request("https://site.dev/admin/upload", { method: "POST", body: form(new Blob([await png()])), headers: { host: "site.dev" } }));
    expect(noOrigin.status).toBe(403);
  });
  it("413 when the declared or actual size is over the limit", async () => {
    expect((await req(form(new Blob([await png()])), { "content-length": String(9 * 1024 * 1024) })).status).toBe(413);
    expect((await req(form(new Blob([new Uint8Array(9 * 1024 * 1024)])))).status).toBe(413);
  });
  it("415 for non-multipart, non-images and SVG", async () => {
    expect((await req("{}", { "content-type": "application/json" })).status).toBe(415);
    expect((await req(form(new Blob(["<svg xmlns='http://www.w3.org/2000/svg'/>"])))).status).toBe(415);
    expect((await req(form(new Blob(["hello"])))).status).toBe(415);
  });
  it("400 for zero or two files", async () => {
    expect((await req(form())).status).toBe(400);
    expect((await req(form(new Blob([await png()]), new Blob([await png()])))).status).toBe(400);
  });
});
```

- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement**

```ts
import { requireAdmin } from "@/lib/admin/require-admin";
import { ImageError, LIMITS, processImage } from "@/lib/images/process";
import { getImagesDb } from "@/lib/images/runtime";
import { saveImage } from "@/lib/images/store";

export const runtime = "nodejs"; // sharp and the MongoDB driver need Node
export const dynamic = "force-dynamic";

const MAX = LIMITS.bytes + 64 * 1024; // file + multipart framing
const reply = (status: number, body: Record<string, unknown>) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Route handlers get no built-in CSRF check: require a browser Origin matching this host. */
const sameOrigin = (req: Request) => {
  const origin = req.headers.get("origin");
  try {
    return !!origin && new URL(origin).host === (req.headers.get("host") ?? new URL(req.url).host);
  } catch {
    return false;
  }
};

async function readBounded(req: Request): Promise<Uint8Array | null> {
  if (!req.body) return new Uint8Array();
  const reader = req.body.getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX) {
      await reader.cancel();
      return null;
    }
    parts.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts) (out.set(p, at), (at += p.byteLength));
  return out;
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
  } catch {
    return reply(403, { error: "forbidden" });
  }
  if (!sameOrigin(req)) return reply(403, { error: "forbidden" });
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("multipart/form-data")) return reply(415, { error: "unsupported" });
  if (Number(req.headers.get("content-length")) > MAX) return reply(413, { error: "too_large" });

  const bytes = await readBounded(req);
  if (!bytes) return reply(413, { error: "too_large" });
  let files: FormDataEntryValue[];
  try {
    files = (await new Response(bytes, { headers: { "content-type": type } }).formData()).getAll("file");
  } catch {
    return reply(400, { error: "bad_form" });
  }
  if (files.length !== 1 || typeof files[0] === "string") return reply(400, { error: "one_file" });
  const file = files[0];
  if (file.size > LIMITS.bytes) return reply(413, { error: "too_large" });

  try {
    const img = await processImage(Buffer.from(await file.arrayBuffer()));
    const db = getImagesDb();
    if (!db) return reply(503, { error: "unavailable" });
    const id = await saveImage(await db, img);
    return reply(201, { id, w: img.w, h: img.h });
  } catch (e) {
    if (e instanceof ImageError) return reply(e.message === "size" ? 413 : 415, { error: "not_an_image" });
    console.error("upload failed", e);
    return reply(503, { error: "unavailable" });
  }
}
```

- [ ] **Step 4:** run → PASS. **Commit** `feat(images): admin upload route`

### Task 6: Media route

**Files:** Create `src/app/media/[id]/route.ts`, `src/app/media/[id]/route.test.ts`.

- [ ] **Step 1: Failing test**

```ts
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
```

- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement**

```ts
import { isAdmin } from "@/lib/admin/require-admin";
import { getPublishedContent } from "@/lib/content/get-content";
import { imageIdsIn } from "@/lib/images/refs";
import { getImagesDb } from "@/lib/images/runtime";
import { readImage } from "@/lib/images/store";

export const runtime = "nodejs";

const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{24}$/.test(id)) return notFound();
  const published = imageIdsIn(await getPublishedContent()).has(id);
  // unpublished images are the owner's drafts: 404 (not 403) for everyone else so ids can't be probed
  if (!published && !(await isAdmin())) return notFound();
  const db = getImagesDb();
  if (!db) return notFound();
  const variant = new URL(req.url).searchParams.get("s") === "thumb" ? "thumb" : "full";
  const data = await readImage(await db, id, variant);
  if (!data) return notFound();
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
      "Cache-Control": published ? "public, max-age=31536000, immutable" : "private, no-store",
    },
  });
}
```

- [ ] **Step 4:** run → PASS. **Commit** `feat(images): media route`

### Task 7: Publish check + cleanup

**Files:** Modify `src/app/admin/actions.ts`, `src/app/admin/actions.test.ts` (auth gate list), add `src/app/admin/images-actions.test.ts`.

- [ ] **Step 1: Failing test** (`images-actions.test.ts`)

```ts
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
```

- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement** in `actions.ts`:

```ts
import { imageIdsIn, orphanIds } from "@/lib/images/refs";
import { getImagesDb } from "@/lib/images/runtime";
import { deleteImages, existingImageIds, listImages } from "@/lib/images/store";
```

In `publish`, after `parsed.success`:

```ts
  const ids = [...imageIdsIn(parsed.data)];
  if (ids.length) {
    const db = getImagesDb();
    const found = db ? await existingImageIds(await db, ids) : new Set<string>();
    const missing = ids.filter((i) => !found.has(i));
    if (missing.length) return { ok: false, error: "Some images are missing. Upload them again.", issues: missing.map((m) => ({ path: "projects", message: `image ${m}` })) };
  }
```

New action:

```ts
const GRACE_MS = 24 * 60 * 60 * 1000;

/** Deletes images referenced by neither the draft nor any kept version, uploaded more than 24 h ago. */
export async function cleanupImages(): Promise<ActionResult<{ deleted: number }>> {
  await requireAdmin();
  const db = getImagesDb();
  if (!db) return { ok: false, error: "MongoDB is not configured" };
  const s = await store();
  const referenced = new Set<string>();
  const draft = await s.getDraft();
  const contents = [draft?.data, ...(await Promise.all((await s.versions()).map((v) => s.version(v.id))))];
  for (const c of contents) {
    const parsed = c && draftContent.safeParse(c);
    if (parsed?.success) for (const id of imageIdsIn(parsed.data)) referenced.add(id);
  }
  const orphans = orphanIds(await listImages(await db), referenced, new Date(), GRACE_MS);
  if (orphans.length) await deleteImages(await db, orphans);
  return { ok: true, data: { deleted: orphans.length } };
}
```

Add `await expect(a.cleanupImages()).rejects.toThrow("forbidden");` to the existing auth-gate test.
- [ ] **Step 4:** run → PASS. **Step 5: Versions page** — add below the list:

```tsx
<CleanupButton />
```

`versions/cleanup-button.tsx`:

```tsx
"use client";

import { AlertDialog, Button } from "@heroui/react";
import { useState } from "react";
import { cleanupImages } from "../../actions";

export function CleanupButton() {
  const [msg, setMsg] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-3 pt-4">
      <AlertDialog>
        <Button size="sm" variant="secondary">Clean up unused images</Button>
        <AlertDialog.Backdrop>
          <AlertDialog.Container>
            <AlertDialog.Dialog className="sm:max-w-[420px]">
              <AlertDialog.Header>
                <AlertDialog.Heading>Delete unused images?</AlertDialog.Heading>
              </AlertDialog.Header>
              <AlertDialog.Body>
                <p>Deletes uploaded images that the draft and the last 10 published versions don't use, if uploaded more than a day ago. This can't be undone.</p>
              </AlertDialog.Body>
              <AlertDialog.Footer>
                <Button slot="close" variant="tertiary">Cancel</Button>
                <Button slot="close" variant="danger" onPress={async () => {
                  const r = await cleanupImages();
                  setMsg(r.ok ? `Deleted ${r.data.deleted} image${r.data.deleted === 1 ? "" : "s"}.` : r.error);
                }}>Delete</Button>
              </AlertDialog.Footer>
            </AlertDialog.Dialog>
          </AlertDialog.Container>
        </AlertDialog.Backdrop>
      </AlertDialog>
      <p aria-live="polite" className="text-sm text-muted">{msg}</p>
    </div>
  );
}
```

- [ ] **Step 6: Commit** `feat(images): publish checks images exist; cleanup of unused images`

### Task 8: Public site

**Files:** Modify `src/components/ui/project-orbit-carousel.tsx`, `src/app/[locale]/page.tsx`, `src/app/[locale]/projects/[slug]/page.tsx`. Create `src/components/gallery.tsx`.

- [ ] **Step 1: Carousel** — `OrbitItem` gains:

```ts
  /** Small image for the strip; falls back to `image`. */
  thumb?: string;
  /** True for a real screenshot (cropped landscape card) instead of the transparent preview card. */
  photo?: boolean;
```

CSS additions (inside the `CSS` string):

```ts
  ".dsh-orbit>img.dsh-photo{height:170px;margin-top:38px;object-fit:cover;border-radius:18px;box-shadow:0 18px 40px -18px rgba(0,0,0,.45)}" +
  ".dsh-th img.dsh-photo{width:64px;height:42px;object-fit:cover;border-radius:8px;margin-top:7px}" +
```

and in the mobile block: `".dsh-orbit>img.dsh-photo{height:72%;margin-top:14%}" +`.
Main image: `className={d.photo ? "dsh-photo" : undefined}`. Strip image: `src={d.thumb ?? d.image}` with the same className.
- [ ] **Step 2: page.tsx** item mapping:

```ts
          image: p.cover ? `/media/${p.cover.id}` : preview(accent),
          thumb: p.cover ? `/media/${p.cover.id}?s=thumb` : undefined,
          photo: !!p.cover,
          alt: p.cover ? pick(p.cover.alt, locale) || p.title : "",
```

(`pick` falls back to EN; empty EN gives the title.)
- [ ] **Step 3: `gallery.tsx`**

```tsx
"use client";

import { useRef, useState } from "react";

type Img = { src: string; thumb: string; alt: string; w: number; h: number };

/** Grid of screenshots; each opens full size in a native <dialog> (Escape closes, focus returns to the thumbnail). */
export function Gallery({ images, closeLabel }: { images: Img[]; closeLabel: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Img | null>(null);
  if (!images.length) return null;
  return (
    <>
      <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
        {images.map((img) => (
          <li key={img.src}>
            <button
              type="button"
              onClick={() => {
                setOpen(img);
                dialog.current?.showModal();
              }}
              className="block w-full overflow-hidden rounded-xl border transition-transform duration-150 ease-out active:scale-[0.98]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- already resized WebP from /media */}
              <img src={img.thumb} alt={img.alt} width={img.w} height={img.h} loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover" />
            </button>
          </li>
        ))}
      </ul>
      <dialog
        ref={dialog}
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="m-auto max-h-[90svh] max-w-[min(92vw,1600px)] rounded-2xl bg-transparent p-0 backdrop:bg-black/70"
      >
        {open && (
          <figure className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- already resized WebP from /media */}
            <img src={open.src} alt={open.alt} width={open.w} height={open.h} className="max-h-[90svh] w-auto rounded-2xl" />
            <form method="dialog" className="absolute right-3 top-3">
              <button className="rounded-full bg-background/90 px-3 py-1.5 text-sm">{closeLabel}</button>
            </form>
          </figure>
        )}
      </dialog>
    </>
  );
}
```

Dictionary: `caseStudy.close: "Close"` / `"閉じる"`, `caseStudy.gallery: "Screens"` / `"画面"`.
- [ ] **Step 4: Case study** — after the summary `<p>`:

```tsx
      {project.cover && (
        // eslint-disable-next-line @next/next/no-img-element -- already resized WebP from /media
        <img
          src={`/media/${project.cover.id}`}
          alt={pick(project.cover.alt, locale) || project.title}
          width={project.cover.w}
          height={project.cover.h}
          fetchPriority="high"
          className="mt-10 aspect-[16/10] w-full rounded-2xl border object-cover"
        />
      )}
```

After the stack section:

```tsx
      {project.gallery.length > 0 && (
        <section className="mt-12">
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">{c.gallery}</h2>
          <Gallery
            closeLabel={c.close}
            images={project.gallery.map((g) => ({ src: `/media/${g.id}`, thumb: `/media/${g.id}?s=thumb`, alt: pick(g.alt, locale) || project.title, w: g.w, h: g.h }))}
          />
        </section>
      )}
```

Hide the "screens are being prepared" note when `project.cover || project.gallery.length`.
- [ ] **Step 5:** `npx tsc --noEmit && npm test` → pass. **Commit** `feat(projects): show uploaded covers and galleries`

### Task 9: Manager UI

**Files:** Create `src/app/admin/(app)/editor/images.tsx`. Modify `sections.tsx`.

- [ ] **Step 1: `images.tsx`**

```tsx
"use client";

import { Button, Description, ProgressBar } from "@heroui/react";
import { useRef, useState } from "react";
import type { ImageRef } from "@/lib/content/schema";
import { ItemList, LText, RemoveButton } from "./fields";

const ACCEPT = "image/jpeg,image/png,image/webp";
const MAX = 8 * 1024 * 1024;
const MESSAGES: Record<number, string> = {
  403: "Your session expired. Sign in again.",
  413: "That file is larger than 8 MB.",
  415: "Only JPEG, PNG or WebP screenshots can be uploaded.",
  503: "Image storage is unavailable. Try again.",
};

/** XHR instead of fetch for upload progress. */
function upload(file: File, onProgress: (p: number) => void): Promise<ImageRef> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/admin/upload");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      if (xhr.status === 201) {
        const { id, w, h } = JSON.parse(xhr.responseText);
        resolve({ id, w, h, alt: { en: "", ja: "" } });
      } else reject(new Error(MESSAGES[xhr.status] ?? "Upload failed."));
    };
    xhr.onerror = () => reject(new Error("Network error."));
    const body = new FormData();
    body.append("file", file);
    xhr.send(body);
  });
}

function Uploader({ label, onDone, disabled }: { label: string; onDone: (img: ImageRef) => void; disabled?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const pick = async (file?: File) => {
    if (!file) return;
    setError("");
    if (!ACCEPT.split(",").includes(file.type)) return setError(MESSAGES[415]);
    if (file.size > MAX) return setError(MESSAGES[413]);
    setProgress(0);
    try {
      onDone(await upload(file, setProgress));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  };
  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (!disabled) pick(e.dataTransfer.files[0]);
      }}
      className="rounded-2xl border border-dashed border-separator p-4"
    >
      <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => pick(e.target.files?.[0])} />
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="secondary" isDisabled={disabled || progress !== null} onPress={() => input.current?.click()}>
          {label}
        </Button>
        <Description>or drop a JPEG, PNG or WebP here (max 8 MB)</Description>
      </div>
      {progress !== null && <ProgressBar aria-label="Uploading" value={Math.round(progress * 100)} className="mt-3" />}
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

function Preview({ img, onChange, onRemove }: { img: ImageRef; onChange: (img: ImageRef) => void; onRemove: () => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
      {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of /media thumb */}
      <img src={`/media/${img.id}?s=thumb`} alt="" width={img.w} height={img.h} className="aspect-[16/10] w-full rounded-xl border border-separator object-cover" />
      <div className="space-y-3">
        <LText label="Alt text (describe the screen)" value={{ en: img.alt.en || "", ja: img.alt.ja }} onChange={(alt) => onChange({ ...img, alt })} max={140} optionalEn />
        <RemoveButton what="this image" onConfirm={onRemove} />
      </div>
    </div>
  );
}

export function CoverField({ value, onChange }: { value: ImageRef | null; onChange: (v: ImageRef | null) => void }) {
  return (
    <section className="space-y-3">
      <h4 className="font-medium">Cover (carousel card and case-study header)</h4>
      {value && <Preview img={value} onChange={onChange} onRemove={() => onChange(null)} />}
      <Uploader label={value ? "Replace cover" : "Upload cover"} onDone={onChange} />
    </section>
  );
}

export function GalleryField({ value, onChange }: { value: ImageRef[]; onChange: (v: ImageRef[]) => void }) {
  return (
    <section className="space-y-3">
      <ItemList
        title="Gallery (case-study page)"
        items={value}
        max={8}
        onChange={onChange}
        create={() => null as unknown as ImageRef} // never called: adding happens through the uploader below
        hideAdd
        name={(img) => img.alt.en || "Screenshot"}
        render={(img, set) => <Preview img={img} onChange={set} onRemove={() => onChange(value.filter((x) => x.id !== img.id))} />}
      />
      <Uploader label="Add screenshot" disabled={value.length >= 8} onDone={(img) => onChange([...value, img])} />
    </section>
  );
}
```

- [ ] **Step 2: `fields.tsx` tweaks** — `LText` gets `optionalEn?: boolean` (passes `isRequired={lang === "en" && !optionalEn}`); `ItemList` gets `hideAdd?: boolean` (hides the Add button).
- [ ] **Step 3: `sections.tsx`** — in `ProjectsEditor` render, after `Tags label="Stack"`:

```tsx
            <CoverField value={p.cover} onChange={(cover) => set({ ...p, cover })} />
            <GalleryField value={p.gallery} onChange={(gallery) => set({ ...p, gallery })} />
```

and `create()` adds `cover: null, gallery: []`.
- [ ] **Step 4:** `npx tsc --noEmit && npm run lint` → clean. **Commit** `feat(admin): upload cover and gallery screenshots`

### Task 10: Verify, audit, docs

- [ ] **Step 1:** `npm test`; `MONGODB_TEST_URI="$(grep '^MONGODB_URI=' .env | cut -d= -f2-)" npx vitest run src/lib/images/store.test.ts` → mongo leg passes; confirm no `*_test_*` databases remain.
- [ ] **Step 2: Manual (dev, real Atlas, owner signed in):** upload a phone screenshot with GPS → download `/media/<id>` and confirm `sharp(...).metadata().exif` is undefined; set alt EN/JA; Save; Preview shows the cover in the carousel and case study; Publish; visitor (private window) sees it with `immutable` cache; unpublished upload → 404 for visitor; remove image → publish → cleanup after 24 h grace (verify with a back-dated test doc only in a throwaway db).
- [ ] **Step 3:** Lighthouse mobile `/en` ≥ 90 / 100 / 100 / 100; `/en/projects/<slug>` with a cover.
- [ ] **Step 4: Security audit** — full mode, inline, on this diff: upload route order, `processImage` format/pixel/metadata handling, `/media` access and headers, cleanup selection, schema migration defaults, CSP. Findings: failing test → fix → `docs/decisions.md`.
- [ ] **Step 5: Decision log** entry (storage, re-encode, route vs action, migration defaults, cleanup grace). **Commit** `docs: project images decisions and audit`.

---

## Self-review notes

- Spec coverage: §3 → Task 5 (+2, 3); §4 → Task 4, publish check Task 7; §5 → Task 6 (+ middleware Task 1); §6 → Task 8; §7 → Task 9, cleanup Task 7; §8 → Tasks 2, 5, 6, 10; §9 → Task 1; §10 → tests per task + Task 10.
- Names used across tasks: `processImage`, `ImageError`, `LIMITS` (process.ts); `saveImage`, `readImage`, `existingImageIds`, `listImages`, `deleteImages`, `ensureImageIndexes`, `Variant` (store.ts); `getImagesDb` (runtime.ts); `imageIdsIn`, `orphanIds` (refs.ts); `imageRef`, `ImageRef` (schema.ts); `cleanupImages` (actions.ts); `CoverField`, `GalleryField` (images.tsx); `Gallery` (gallery.tsx).
- Verify while building: HeroUI `ProgressBar` props (`value`, `aria-label`) against the MCP docs; sharp `withExif` exists in 0.35 (used only in tests).
