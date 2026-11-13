# Project Images: Design

Status: approved 2026-11-13. Builds on `2026-11-13-portfolio-manager-design.md` (phase 8, shipped).

## 1. Goal

Upload project screenshots in the portfolio manager. A cover image fills the projects carousel card and its strip thumbnail; a gallery shows on the case-study page. Projects without a cover keep the empty preview card.

## 2. Decisions (locked with the owner)

| Topic | Decision |
|---|---|
| Storage | MongoDB GridFS in the existing Atlas database (`MONGODB_DB`). No new vendor or secret. |
| Per project | `cover` (0–1) + `gallery` (0–8). Each image has EN/JA alt text; gallery is reorderable. |
| Processing | Re-encode on upload with `sharp` (rejected alternative: store originals and let `next/image` resize per request). |

## 3. Upload pipeline

`POST /admin/upload` (route handler, Node runtime). Server actions are not used because their default body limit is 1 MB and raising it would raise it for every action.

Order, failing closed:
1. `requireAdmin()` → 403.
2. `Origin` must equal the site origin → 403 (route handlers have no built-in CSRF check).
3. `Content-Type: multipart/form-data`, `Content-Length` ≤ 8 MB → 413/415; the body is read with an 8 MB cap regardless of the header.
4. Exactly one file field `file`. Its bytes go to `processImage()`; the browser's declared type and file name are ignored.
5. `processImage(buffer)`:
   - `sharp(buffer, { limitInputPixels: 40_000_000, failOn: "error" })`; `metadata().format` must be `jpeg`, `png` or `webp` (rejects SVG, GIF, HEIC, anything else) → 415.
   - `.rotate()` (apply EXIF orientation), metadata is dropped by default.
   - full: `resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 })`.
   - thumb: `resize({ width: 480, height: 480, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 })`.
6. Both buffers are written to GridFS bucket `images` as one logical image: files `<id>-full` / `<id>-thumb` share an `imageId` (24-hex) in metadata, plus `w`, `h`, `bytes`, `uploadedAt`.
7. Response `201 { id, w, h }`. Nothing is public until a draft that references the id is published.

Errors return `{ error }` with 400/403/413/415/503 and never echo file contents.

## 4. Content model

`project` (in `src/lib/content/schema.ts`) gains:

```ts
ImageRef = { id: string /* ^[0-9a-f]{24}$ */, w: int 1..1600, h: int 1..1600, alt: { en: string ≤140, ja: string ≤140 } }
cover: ImageRef | null
gallery: ImageRef[] // max 8
```

- `alt.en` may be empty in the schema; the site falls back to the project title (the cover sits next to the title, so an empty alt is not misleading).
- `publishableContent` adds: no image id used twice inside one project.
- On publish (`publish` action) every referenced id must exist in GridFS, otherwise the publish fails with the missing ids listed.
- Seed: `cover: null, gallery: []` for every project.

## 5. Serving

`GET /media/[id]` with `?s=thumb` for the 480 px variant (default full).

- `id` must match `^[0-9a-f]{24}$` → else 404.
- Public if the id is referenced by the latest published content (set of ids cached with tag `content`). Otherwise served only to `isAdmin()` (draft preview / manager); anyone else gets 404, not 403, so ids can't be probed.
- Headers: `Content-Type: image/webp`, `X-Content-Type-Options: nosniff`, `Content-Disposition: inline`; published → `Cache-Control: public, max-age=31536000, immutable` (ids never change); admin-only → `private, no-store`.
- Streams from GridFS; missing file → 404.
- `img-src 'self'` in the existing CSP already covers `/media`.

## 6. Public site

- Carousel (`src/app/[locale]/page.tsx`): `image` = cover full URL when present, else `preview(accent)`; strip thumbnail uses `?s=thumb`. Alt = cover alt for the locale, else the project title. `width/height` from the ref so nothing shifts.
- Case-study page: cover as a 16:10 header image (eager, `fetchPriority="high"`), gallery as a responsive grid (lazy). Each gallery image opens full size in a native `<dialog>` with Escape/close button and focus return. No new dependency.

## 7. Manager UI

In `ProjectsEditor` (HeroUI), per project:
- **Cover** slot: drop zone / file picker (`accept="image/jpeg,image/png,image/webp"`), upload progress, preview (`/media/<id>?s=thumb`), EN/JA alt fields, Replace, Remove (confirm).
- **Gallery**: same uploader, list with thumbnail, alt fields, ↑/↓ reorder, Remove (confirm); disabled at 8.
- Client pre-checks type and 8 MB for fast feedback; the server is the authority.
- Removing an image only unlinks it from the draft.

Versions page gains **Clean up unused images**: deletes GridFS images referenced by neither the draft nor any kept version (last 10), and only if uploaded more than 24 h ago (an upload in progress is never collected). Confirm dialog shows the count first.

## 8. Security

Threats: upload of non-images/polyglots (SVG script, HTML), decompression bombs, metadata leaks (EXIF GPS), unauthorized upload/delete, CSRF on the upload route, probing unpublished images, storage exhaustion.
Controls: §3 order (auth → origin → size → real decode → re-encode); 40 MP pixel cap; only WebP leaves the server; nosniff + fixed type; unpublished images 404 for visitors; 9 images per project × 30 projects caps steady-state use, cleanup removes orphans. Full `security-audit` on the diff before push.

## 9. Environment

No new variables. `sharp` becomes a direct, exactly pinned dependency (`0.35.5`, the version Next already installs) so production installs it on every host.

## 10. Testing

- Unit: `processImage` (real PNG/JPEG/WebP pass and come out WebP within bounds; SVG, GIF, HTML-renamed-.png, truncated file, >40 MP image rejected; EXIF GPS absent after processing; orientation applied); upload route (no session, wrong origin, oversize, wrong type, two files); media route (bad id, unknown id, unpublished for visitor vs admin, headers); schema (ImageRef bounds, duplicate id, max 8); cleanup selection (keeps draft/version refs and recent uploads).
- Integration (`MONGODB_TEST_URI`, throwaway db): upload → publish → public fetch → cleanup.
- Manual: upload a phone screenshot with GPS, confirm metadata gone; carousel and case study in EN/JA, light/dark; Lighthouse mobile unchanged (≥ 90 / 100 / 100 / 100).

## 11. Out of scope

Cropping/editing in the browser, images for sections other than projects, video, external image URLs, AVIF variants.
