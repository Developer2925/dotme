# Decision log

## 2026-11-13 — Phase 1 (foundation)

**Stack:** Next.js 15 App Router, Tailwind v4, Motion, next-themes, Vitest. No Express: one contact endpoint fits a Route Handler. No Three.js: spatial depth via Motion + CSS 3D.

**Dependency fixes**
- `next@15.5.29` bundles `postcss@8.4.31` (GHSA-qx2v-qp2m-jg93 and related, High). Overridden to `^8.5.32` in `package.json` `overrides`. `npm audit --omit=dev`: 0.
- `minimatch` (dev-only, via typescript-eslint, GHSA-g3hv-75wg-m249, moderate): `npm audit fix` downgraded typescript-eslint to v6 and broke ESLint 9, so reverted; instead overrode the nested `minimatch` to `^11.0.1`. Lint, tests, build green; `npm audit`: 0.

**Security audit (inline, phase 1 diff).** Ran inline per user CLAUDE.md (no hunter/verifier agents; skill validators not run).
- Surfaces: locale middleware redirect, `Accept-Language` parsing, layout, navbar (client-only, no data), `next.config.ts` headers, dependencies, tracked files.
- Checks run against a local production build: `//evil.com` → 308 same-origin `/evil.com`; `/%5Cevil.com` → 404; spoofed `Host` → redirect stays relative; 32 KB `Accept-Language` → 431 from server; no `dangerouslySetInnerHTML`/`eval`/`innerHTML` in `src`; no secrets in tracked files; `.env*` ignored.
- Confirmed findings: none.
- Informational: CSP keeps `script-src 'unsafe-inline'` (Next bootstrap + next-themes inline script). No XSS sink exists today. Revisit with nonce-based CSP if user-generated content is ever rendered.
- Needs validation (deploy): headers must survive the hosting layer; re-check with `curl -I` on the deployed URL.
- Not covered: contact API (phase 6), runtime on real hosting.

## 2026-11-13 — Phase 2 (hero, cursor, smooth scroll, section stack)

**Decisions**
- Locomotive Scroll **v5** (Lenis, native scroll underneath). v4's transform-based scroll would break `position: sticky`, IntersectionObserver and Motion `useScroll`. Lenis `anchors: true` handles in-page links.
- Sections stack (sticky, next slides over, covered one scales to 0.92 and dims). Progress is computed in JS from measured marker positions: Motion's native ViewTimeline path collapsed the `["start end","start start"]` range to `0%–0%`.
- Ids live on zero-height, non-sticky markers; the navbar's active section reads marker positions, because stuck sections stay in view after being covered.
- Avatar: 9 stacked poses; the outgoing pose stays opaque under the incoming one, so the body never goes see-through. No `preserve-3d` (Chrome dropped the pose layer); chip depth is a tilt-driven parallax. First pose decodes synchronously so it paints on first frame.
- Floating chips: tools used with Claude, icons from `thesvg` mono variants rendered as CSS masks (no HTML injection; icons take the theme colour).
- Projects horizontal track and education stepper moved to phase 3 (need content).

**Security audit (inline, phase 2 diff).** New deps `locomotive-scroll@5.0.2`, `lenis`, `thesvg@4.0.7`: MIT, no install scripts. `npm audit`: 0. No HTML sinks; icon SVGs come from a pinned dependency at build time and are only used as `mask-image` data URIs (covered by `img-src data:`). Cursor label reads a `data-cursor` attribute rendered as React text. Production build under CSP: no console errors. Confirmed findings: none. Not covered: reduced-motion path was code-reviewed only, not emulated.

## 2026-11-13 — Phase 3 (about, projects, skills, activity, experience, education)

**Decisions**
- Projects use the 21st.dev "Dish Orbit Carousel" (GSAP + ScrollTrigger), adapted in `src/components/ui/project-orbit-carousel.tsx`: project fields, `loop` removed (looping jumped the scroll back and trapped the page), embedded font removed (CSP `font-src 'self'` blocks data: fonts), site tokens instead of `--color-*` (Tailwind v4 `@theme inline` does not emit them). Pure helpers live in `orbit-math.ts` with tests.
- Project plates are generated SVG monogram discs (`lib/plate.ts`) until round screenshot cut-outs exist.
- Skills: only skills backed by a project stack or recorded evidence (`EVIDENCE` in `content/skills.ts`); `content.test.ts` fails on any unbacked label. Removed per owner: Python, Vertex AI, RAG, Ollama, PostgreSQL, Next.js.
- Skill levels are self-assessed drafts; project counts are computed from `content/projects.ts`.
- GitHub activity parsed server-side from the public calendar, revalidated daily; hidden if unreachable.
- Education ordered most recent first.
- Verification note: the in-app browser pane runs at 0 rAF/s while hidden, so scroll-driven checks were done in Chrome.

**Security audit (inline, phase 3 diff).** New dep `gsap@3.15.1` (standard no-charge licence, no install scripts); `npm audit`: 0.
- `getContributions`: fixed host, username validated `^[A-Za-z0-9-]{1,39}$`, 8 s timeout, parser returns only dates/levels/counts (tested with a hostile `<script>` cell). No SSRF surface.
- `plate()`: name XML-escaped, accent validated as 6-digit hex (tested); rendered via `<img>` so SVG cannot run script.
- Carousel `<style>` is a static constant; no user input reaches it. No `dangerouslySetInnerHTML` / `innerHTML` / `eval` in `src`.
- Confirmed findings: none. Not covered: mobile layout of the carousel (container-query path) was not checked in a real browser; reduced-motion path code-reviewed only.
- Performance note: first-load JS 216 kB (GSAP + carousel). Revisit in phase 7.

## 2026-11-13 — Phase 4 (case studies, page transitions)

**Decisions**
- Page transitions use the View Transitions API directly (no library): `TransitionProvider` wraps `router.push` in `document.startViewTransition` and releases the snapshot when `usePathname` changes (2 s safety timeout). CSS in `globals.css`: old page recedes, new page slides up over it. Falls back to a plain push when the API is missing or `prefers-reduced-motion` is set.
- `shouldTransition` (tested) limits animation to plain left clicks to a different same-origin path; modifier clicks, `_blank`, other origins, same-page and hash-only links stay native.
- Navbar has its own `view-transition-name` so it stays put while pages swap; on case-study pages its links point to `/{locale}#id` and no section is highlighted.
- Case studies (`/[locale]/projects/[slug]`, statically generated, `dynamicParams = false`) show only existing facts: summary, description, stack, year, type. No invented problem/role/outcome sections; a "being prepared" note stands in until the owner supplies screens and details.
- Phase 8 (portfolio manager with tracked GitHub repos) queued in the spec; see memory note.

**Security audit (inline, phase 4 diff).** No new dependencies; `npm audit`: 0. Navigation targets come only from typed content and locale constants; `shouldTransition` rejects cross-origin URLs before `router.push`. Slugs are validated by `generateStaticParams` + `dynamicParams = false` (unknown slug → 404, checked). No HTML sinks. Confirmed findings: none. Not covered: reduced-motion path (code-reviewed only); View Transitions verified in Chrome only (Safari/Firefox fall back to instant navigation).
- Dev-server note: running `next build` while `next dev` is up corrupts `.next`; stop dev first.

## 2026-11-13 — Phase 5 (scroll pet)

**Decisions**
- Sprites normalised onto one 400×400 transparent canvas, feet bottom-centred, at one scale, as WebP (7 files, 116 KB total). `pet-point` arrived ~2.6× too large and is scaled to the height of `pet-sit`; without this the pet would jump in size when it points. Sources live in `design-src/pet/` (not shipped); regenerate with `python3 scripts/normalize-pet.py`.
- Behaviour is pure logic in `pet-state.ts` (tested): happy > walking > pointing > sleeping (20 s) > sitting (600 ms) > idle. Walk frames alternate every 150 ms while scrolling; facing flips with scroll direction.
- Position is a CSS variable `--p` fed by a spring on `scrollYProgress`, moved with a transform-only `translate` calc, so the pet lags the scroll slightly. The tip bubble and its tail are positioned from the same variables, clamped inside the viewport (checked at 375 px, p = 0 / 0.5 / 1).
- One tip per section per visit, after 1.2 s in the section, 7 s on screen. Closing a tip silences the rest of the visit; "Hide pet" removes the pet for the visit. Copy is limited to true statements (e.g. skills tip relies on the evidence test).
- The pet is a link to the next section (Lenis smooths the anchor); at Contact it points back to the top. It is `pointer-events: none` in the Projects section, where the pinned carousel has its own controls along the bottom edge.
- Reduced motion: the pet is not rendered. Home page only (not on case-study pages).
- `window.dispatchEvent(new Event("pet:happy"))` makes it cheer for 3 s and counts as activity; the contact form (phase 6) will fire it on success.
- Owner decision recorded for phase 8: tracked GitHub repos are limited to the personal account `Developer2925`; no other accounts or orgs.

**Security audit (inline, phase 5 diff).** No new dependencies; `npm audit`: 0. No user input reaches the component: sprite paths and tip keys are constants/typed, CSS custom properties are static strings, no HTML sinks. `pet:happy` is a same-origin DOM event with no privilege. Confirmed findings: none. Not covered: reduced-motion path (code-reviewed only), Safari/Firefox rendering of `translate:` and `clamp()` calc (supported in current versions, not run).

## 2026-11-13 — Phase 6 (contact form, API, footer) and two UI fixes

**Decisions**
- `POST /api/contact` (Node runtime) → `handleContact` (pure, tested) → `ContactStore`. Order: origin → zod validation → honeypot → rate limit → save, so invalid requests never touch the database or burn a visitor's quota.
- Validation: strict zod schema (unknown keys rejected, values must be strings: operator objects like `{"$gt":""}` are rejected and tested), control characters stripped, email lower-cased, caps 80 / 254 / 10–4000. 400 names only the failing fields.
- Abuse controls: hidden honeypot (odd field name so autofill ignores it; bots get the same 200 as people), 5 messages per visitor per hour, plus a global 60/hour cap because `x-forwarded-for` is only trustworthy behind the host's proxy, body capped at 16 KB (checked on Content-Length and while streaming), JSON content type required, cross-origin browser posts rejected (403). No CAPTCHA.
- Privacy: the IP is never stored, only an HMAC-SHA256 (keyed with `CONTACT_HASH_SECRET`) truncated to 128 bits, used for the rate limit. Rate-limit documents expire via a Mongo TTL index.
- Fails closed: no `MONGODB_URI` in production → 503 (never an in-memory fallback); missing hash secret → 503; any store error → 503 with no driver details (tested: connection strings never reach the response or logs, only the error name).
- `next dev` without a URI uses an in-memory store so the form can be tried before Atlas exists.
- Contact section: email row (`omdhakulkar2925@gmail.com`, published at the owner's request), GitHub / LinkedIn / Instagram, a footer with the same links, and back-to-top. The form fires `pet:happy` on success.
- Fixed: project titles lost the bottom of descenders (p, g, y, J) because the wipe animation's `clip-path` crops to the title box and `line-height: 1` leaves no room; the box now has `.25em` padding below the baseline with a matching negative margin. Checked "Graph", "Type", "Inventory" at desktop; all 12 titles fit horizontally at 375 px and 1633 px.
- Fixed: the contribution tooltip was cropped at the first row and the first/last columns because it sat inside the horizontally scrolling container. It now lives outside the scroller and is nudged sideways to stay inside the card (checked on first, last, top-row and last-column cells).
- Fixed: a section's pet tip now closes when you leave that section.

**Security audit (inline, phase 6 diff).** New deps `zod@4.6.7`, `axios@1.21.1`, `mongodb@7.9.0`: permissive licences, no install scripts, `npm audit`: 0. This is the first public unauthenticated write endpoint.
- Confirmed findings: none.
- Reviewed: NoSQL operator injection (typed strings only, tested), oversized/streamed bodies (tested), CSRF-style cross-origin posts (tested), IP exposure (hash only, tested), error leakage (tested), rate-limit bypass by header spoofing (global cap, tested), rate-limit race (single atomic upsert in the Mongo store), stored data rendered nowhere as HTML.
- Not covered / needs validation: (1) the Mongo store has only run against the in-memory double; 5 integration tests in `contact-mongo.test.ts` run when `MONGODB_TEST_URI` is set; (2) `x-forwarded-for` behaviour on the real host; (3) no email notification and no auto-deletion of messages (retention is manual until the phase 8 manager); (4) no CAPTCHA, so a determined human can still send up to 5 messages per hour per IP; (5) publishing the email invites address harvesting by scrapers.

## 2026-11-13 — Phase 6 addendum: verified against real MongoDB Atlas

With the owner's `.env` in place (git-ignored; values never printed), the 5 opt-in integration tests in `contact-mongo.test.ts` passed on Atlas (atomic upsert under 25 concurrent hits, window reset, TTL index, insert) on a throw-away database that was dropped afterwards. An end-to-end run through the real route on another throw-away database confirmed: 5 messages stored then 429, a second visitor accepted, invalid input rejected, honeypot ignored, stored fields exactly `name, email, message, locale, ipHash, createdAt, read`, no raw IP in any document, keyed 128-bit hashes, TTL index present. The owner's real `portfolio` database was not read or written.

## 2026-11-13 — Phase 7 (performance, accessibility, final audit)

**Method.** Lighthouse 13.6.0, run from outside the project (nothing added to its dependencies), against a production build, mobile (simulated slow 4G, 4× CPU) unless stated.

| | Perf | A11y | Best practices | SEO | LCP | TBT | CLS | transfer |
|---|---|---|---|---|---|---|---|---|
| Before (mobile) | 75 | 91 | 100 | 91 | 8.1 s | 0 | 0 | 1140 KB |
| After (mobile, 4 runs) | 90–92 | 100 | 100 | 100 | 3.4–3.6 s | ≤70 ms | 0.002 | 787 KB |
| After (desktop) | 100 | 100 | 100 | 100 | 0.7 s | 0 | 0 | |
| After (mobile `/ja`) | 91 | 100 | 100 | 100 | 3.5 s | 0 | 0 | |
| After (mobile case study) | 100 | 100 | 100 | 100 | 0.8 s | 0 | 0 | |

Observed (unthrottled) LCP is about 0.3 s; the throttled number is dominated by the slow shared link.

**Changes and why**
- Dropped `Noto Sans JP`: next/font shipped ~120 unicode-range slices and the page pulled ~10 (≈220–370 KB) for a few Japanese strings. Japanese now uses an explicit system stack (Hiragino, Yu Gothic, Meiryo, Noto CJK; Mincho/serif equivalents for headings), named so Han characters get Japanese forms on any page language. Trade-off: Japanese glyphs differ slightly per OS.
- `JetBrains Mono` no longer preloaded.
- Avatar: only the centre pose loads first (`fetchpriority=high`); the other eight mount after the page is idle (`useIdleReady`) and a pose is selectable only once its image has loaded, so the avatar can never go blank. Pet: one sprite first, the rest after idle.
- The orbit carousel (GSAP + ScrollTrigger, ≈50 KB gzipped) loads after idle via `next/dynamic` (ssr: false). Until then a same-height placeholder (shared `trackHeight`, tested) keeps the layout identical (4132 vs 4131 px measured) and a screen-reader/crawler text list stays in the HTML. First-load JS 245 → 174 kB.
- axios is imported on submit, not on first paint.
- Language switch link no longer prefetches the other page (33 KB).
- Favicon: default 26 KB icon replaced by `icon.png` (2 KB) and `apple-icon.png` (6.5 KB) from the avatar.
- Accessibility: About `<dl>` structure, language link accessible name contains its visible text, 24 px carousel pager targets, pager clear of the header, education steps recede by scale and background instead of `opacity` (which gave 2:1 text contrast).
- SEO: `metadataBase`, canonical, absolute `hreflang` (+ `x-default`) and Open Graph; needs `SITE_URL` at deploy (documented in `.env.example`).
- Pet tip bubble is click-through except its two buttons, so it never blocks the carousel strip beneath it.

**Not done (judgement calls).** Skill/hero icon masks are inlined as data URIs 143 times (≈177 KB raw, 65 KB gzipped HTML); deduplicating them into shared CSS classes would shave ~15–20 KB gzipped from the document. Motion (~30 KB) could shrink further only by dropping `layoutId`. Both are optional.

**Final security audit (inline, whole codebase).**
- Secrets: the owner's real `MONGODB_URI`, database password and `CONTACT_HASH_SECRET` appear in 0 committed or tracked files across all commits; only `.env.example` was ever committed; no generic secret patterns (URIs with credentials, GitHub/AWS/OpenAI-style tokens, private keys) in history.
- Dependencies: `npm audit` 0; no install scripts in any production dependency; licences MIT/Apache-2.0 plus GSAP's free standard licence.
- Live headers on pages and on `/api/contact`: CSP, `X-Frame-Options: DENY`, `nosniff`, referrer and permissions policies, HSTS; no `X-Powered-By`; API replies `no-store`.
- Code: no HTML sinks or dynamic code; both external links carry `noopener noreferrer`; no user input reaches CSS, the DOM as HTML, or a database operator.
- Confirmed findings: none.
- Residual risks / needs validation: (1) CSP keeps `script-src 'unsafe-inline'` for Next's bootstrap and the theme script; nonces would remove it; (2) `x-forwarded-for` behaviour on the real host (global cap is the backstop); (3) Atlas hardening is the owner's side: use a database user limited to `readWrite` on `portfolio`, and an IP allow-list where the host has fixed egress; (4) messages are kept until deleted: no retention policy or deletion UI until phase 8; (5) the repo currently looks private; if it is ever made public, `docs/` contains the owner's email and summaries of internal projects; (6) reduced-motion and Safari/Firefox paths were reviewed in code, not run.

## Phase 8 — Portfolio manager (2026-11-13)

Spec: `docs/superpowers/specs/2026-11-13-portfolio-manager-design.md`. Plan: `docs/superpowers/plans/2026-11-13-phase-8-portfolio-manager.md`.

**Decisions**
- Content lives in MongoDB as one zod-validated `SiteContent` document: `content_draft` (single doc, optimistic `rev`) and `content_versions` (last 10). The public site reads the newest version through `getContent()` (`unstable_cache`, tag `content`) and falls back to `seed` (today's `src/content` + dictionaries) when Mongo is unset, empty, unreachable or holds an unpublishable doc.
- Two schemas: `draftContent` (shape and limits; saving) and `publishableContent` (plus unique slugs/ids and the no-invented-skills rule; publishing and every public read).
- Core + custom fields: every section and item has `custom: CustomField[]` (text / link / list, max 12). Links accept only `https:` and `mailto:`; social links only `https:`. Rendered by one `Details` component as text.
- Auth.js `next-auth@5.0.0-beta.32` (pinned exact; beta tag, review on each upgrade). Google + GitHub, JWT sessions (8 h). Allowlist only in env: `ADMIN_GOOGLE_EMAIL` (verified email) and `ADMIN_GITHUB_ID` (numeric id, not the username). `signIn` refuses everyone else; `requireAdmin()` re-checks the allowlist in every server action, `requireAdminPage()` in every admin page (layouts and pages render in parallel, so the layout gate alone is not enough).
- HeroUI `@heroui/react@3.2.7` / `@heroui/styles@3.2.7` only under `/admin` (its own root layout and CSS). A test fails if `src/components`, `src/app/[locale]` or `globals.css` import `@heroui/`. HeroUI is client-only, so server pages import it via `src/app/admin/ui.tsx`.
- Tracked repos: only repos whose `owner.id` equals `ADMIN_GITHUB_ID`, stored by numeric repo id (renames survive, transfers drop out). Stats via read-only `GITHUB_TOKEN`, cached 1 h (tag `repos`). Private repos hide their name unless opted in.
- `/admin`, `/admin/*`, `/api/auth/*`: `Cache-Control: private, no-store`, `X-Robots-Tag: noindex, nofollow`, CSP `form-action` adds Google and GitHub for the OAuth redirect. `robots.txt` disallows `/admin` and `/api`. Middleware skips `/admin`.
- Case studies: `dynamicParams` is now true; `generateStaticParams` uses `getPublishedContent()` (it runs outside a request, where `draftMode()` throws).

**Deviations from the spec**: one editor page with a section switcher (unsaved edits survive switching); up/down buttons instead of drag-and-drop; preview via Next `draftMode()` on the real `/en`/`/ja` pages; manual "delete older than N days" (default 180) instead of a schedule; repos sorted by add time; project custom fields on the case-study page, section-level ones under the carousel.

**Verification**: 152 unit tests + 13 Atlas integration tests (throwaway databases, dropped; `portfolio` untouched). Manual run in dev with a memory store and a locally minted test session: edit → save → publish → live; draft visible only in the owner's preview; rollback restores the earlier version. Lighthouse mobile `/en`: 90 / 100 / 100 / 100, LCP 3.6 s (unchanged from phase 7); `/en` first-load JS unchanged at 174 kB and loads no HeroUI CSS.

**Security audit (full, inline, phase 8 diff `4ea881a..phase-8-manager`).**
- Entry points: 9 exported server actions (3 content, 3 inbox, 3 repos) all call `requireAdmin()` first; sign-in/sign-out actions are unauthenticated by design. Route handlers: `/admin/preview` checks `isAdmin()` (403 otherwise, locale whitelisted, no open redirect); `/admin/preview/exit` only clears the preview cookie. Unit test proves every content action throws before touching storage without a session.
- Access matrix (dev, test tokens): no cookie → 307 to login; valid session for a non-allowlisted GitHub id → 307; owner → 200, on all four admin pages.
- Injection: content is rendered as React text; link schemes validated on save and again on every public read; slugs, ids, icon keys are regex/enum bound; project titles reach the plate SVG through the existing escaper; GitHub calls only go to `api.github.com` with a regex-bound name or a numeric id; inbox ids must be 24-hex ObjectIds; retention days bounded 7–3650.
- Draft leakage: drafts are served only when the preview cookie is set and `isAdmin()` passes; a visitor with a stolen preview cookie still gets the published version.
- Secrets: no secret values in the repo; `GITHUB_TOKEN` and OAuth secrets are read server-side only; `ipHash` is never sent to the inbox page.
- Headers verified live on the production build (admin and auth routes carry the stricter set above; public pages unchanged). `npm audit --omit=dev`: 0.
- Confirmed findings: none.
- Needs validation at deploy: (1) on a non-Vercel host Auth.js needs `AUTH_URL` or `AUTH_TRUST_HOST=true`, and cookies must come out `__Secure-` over HTTPS; (2) OAuth callback URLs must exactly match the deployed `SITE_URL`; (3) `/api/auth/*` answers 500 until `AUTH_SECRET` is set (fails closed, but noisy).
- Not covered: real Google/GitHub sign-in (needs the owner's OAuth apps), tracked-repo add against the live GitHub API (needs `GITHUB_TOKEN`), Safari/Firefox rendering of the admin UI.

**Phase 8 follow-ups (2026-11-13)**
- Sign-in buttons carry Google (brand colours) and GitHub (follows text colour) icons; both neutral style.
- Repositories page suggests the owner's repos (`listOwnedRepos`: `/user/repos?affiliation=owner`, filtered by `owner.id`, max 300, newest push first, minus already tracked) in a HeroUI ComboBox; typing a name not in the list still works. Listing runs server-side behind `requireAdminPage()`; `addRepo` still re-checks ownership, so suggestions are a convenience, not a trust input. Descriptions render as text.
- Admin: sidebar sticky on desktop with logo (the site icon) and name; Locomotive/Lenis smooth scroll reused via `SmoothScroll`, which now takes a `prevent` selector so dialogs and listboxes scroll natively; scrollbar hidden like the public site; `suppressHydrationWarning` on admin `<html>`/`<body>` (browser extensions such as ColorZilla inject attributes there).
- Audit (guidance, diff-scoped): no new mutation or route; the only new GitHub call is server-side, admin-only, read-only and fixed to `api.github.com`. No findings.
- Versions: rollback only had targets from the second publish on, so after one publish nothing was offered. Added "Built-in content → Restore" (rollback id `builtin` publishes the seed) and a hint when only one version exists. Test: `src/app/admin/rollback.test.ts` (restores seed; unknown ids write nothing). Audit (guidance, diff-scoped): the new id is a fixed literal, still behind `requireAdmin()`; no findings.

## Project images (2026-11-13)

Spec `docs/superpowers/specs/2026-11-13-project-images-design.md`, plan `docs/superpowers/plans/2026-11-13-project-images.md`.

**Decisions**
- Storage: MongoDB GridFS bucket `images` in the existing Atlas database (no new vendor/secret). One logical image = `<id>-full.webp` (≤1600 px) + `<id>-thumb.webp` (≤480 px), linked by `metadata.imageId` (24-hex).
- Every upload is decoded and re-encoded with `sharp` 0.35.5 (pinned, direct dependency): only JPEG/PNG/WebP by decoded format (browser type/name ignored), 8 MB, 40 MP cap, EXIF orientation applied, all metadata dropped (verified: a JPEG with GPS EXIF comes out with none).
- Upload is a route handler (`POST /admin/upload`), not a server action, because server actions default to a 1 MB body. Order: `requireAdmin()` → same-origin `Origin` → multipart + size (header and actual bytes, capped stream) → one file → `processImage` → store.
- `/media/[id]`: published images public with `immutable` caching; ids only referenced by drafts are served to the owner (`private, no-store`) and 404 to everyone else. `/media` is excluded from the locale middleware.
- Content: `project.cover` (`ImageRef | null`) and `project.gallery` (≤ 8) with schema defaults, so content saved before this change keeps parsing; the admin page now uses the parsed draft. Publish fails if a referenced image is missing from storage.
- Cleanup (Versions page): deletes images referenced by neither the draft nor the last 10 versions and older than 24 h.
- Public: covers replace the empty preview card in the carousel (cropped landscape, `?s=thumb` in the strip); case studies show the cover header and a gallery grid with a native `<dialog>` viewer.

**Verification**: 184 unit tests; GridFS store test on a throwaway Atlas database (dropped). Live run (dev, real Atlas, owner session): 2400×1500 PNG → 1600×1000 WebP (9 KB) + 480 px thumb, served privately to the owner and 404 to a visitor; disguised SVG → 415; editor upload shows the preview and EN/JA alt fields. Both test uploads deleted afterwards (images left: 0); the draft was not modified.

**Security audit (full, inline, diff `main..project-images`)**: upload without session → 403 (live), foreign/missing Origin → 403, oversize declared/actual → 413, SVG/GIF/HTML/truncated/48 MP → 415 (tests); media ids regex-bound, traversal → 404 (live), fixed `image/webp` + `nosniff`; alt text rendered as attributes only; no HTML sinks; `npm audit` 0. Confirmed findings: none. Informational: image ids are MongoDB ObjectIds (time-ordered, guessable); harmless because unpublished ids 404 for visitors whatever the guess, but a CDN may keep serving an image for a while after it is unpublished (immutable cache). Not covered: `next build` (dev server was running), Lighthouse with real covers, Safari/Firefox, HEIC (refused by design).

## Readable publish dialog (2026-11-13)

The publish dialog listed raw dotted paths (`projects.items.3.gallery.0.alt.en`) and JSON values. `describeChanges` (`src/lib/content/describe.ts`) now labels each change with a breadcrumb that names the item (title/label/company/school) instead of its array index, shows EN/JA, and reports an image once (id, w and h collapse into one change) with before/after thumbnails from `/media/<id>?s=thumb`. Whole added or removed items show a New/Removed badge instead of JSON. `diffPaths` is unchanged. Image ids reach the `<img src>` only after `imageRef` (24-hex) validation. Diff-scoped security review: admin UI only, no new input, no HTML sinks. No findings. Not covered: visual check in the browser with a real draft.

## Liquid Glass navbar (2026-11-13)

Navbar and its mobile sheet use `.liquid-glass` (`globals.css`): card colour at 44% over a white sheen gradient, `backdrop-filter: blur(16px) saturate(180%)`, inset specular top edge and a masked gradient rim light. Active pill keeps a solid `foreground` fill (contrast over any backdrop), with an inset highlight; inactive links moved from `muted-foreground` to `foreground/70` for legibility on glass. The sheet is nested inside the blurred nav, and a backdrop-filter inside another one sees none of the page, so it gets a 96% tint and no blur (`.liquid-glass-opaque`). Fallbacks: opaque `--card` when `backdrop-filter` is unsupported or `prefers-reduced-transparency: reduce`. Rejected: SVG displacement-map refraction (Chromium-only, and an unsupported `backdrop-filter: url()` would drop the blur in other browsers). Presentation CSS only, no input or data path touched; exempt from audit. Checked in the browser: desktop dark and light, mobile sheet. Not checked: Safari, Firefox, Lighthouse contrast with the new tint.

## Liquid Glass: refraction, magnification, and a backdrop bug (2026-11-13)

**Bug found:** the navbar header carried a permanent `view-transition-name: site-nav`. A named element is a backdrop root, so the nav's `backdrop-filter` saw nothing behind it: the blur had never worked (this predates the glass restyle; the old `backdrop-blur-md` was dead too). Fix: `runTransition` (transition-provider) sets `data-vt` on `<html>` only while a view transition runs, and `html[data-vt] .site-nav` carries the name then. Outside transitions the glass sees the page; during the ~0.7 s transition the bar stays put, with tint but no blur.

**Refraction (Chromium only):** `glass-math.ts` builds a displacement map for the bar's size (inward offsets: radial zoom 1.12 plus a curved rim 14 px wide); `GlassFilter` renders it as an SVG `feImage` + `feDisplacementMap` filter and sets `data-refract` on the nav, which switches the backdrop-filter to `url(#lg-nav)`. Offsets point inward so the filter never reads outside the element (a backdrop filter cannot). Gated on `userAgentData` brand "Chromium": other engines keep the plain blur (an unsupported `url()` there would drop the blur as well). Internal reflection: extra inset highlights at the top-left and bottom-right rim. Mobile sheet unchanged (opaque tint). Verified in the browser with a striped test pattern: stripes bend and shift at the rim with the filter, smear without it; the nav stays a separate layer during a jump. Not checked: Safari/Firefox (fallback blur by design), light theme with the filter, CPU cost while scrolling on low-end devices.

## Waterline liquid navbar (2026-11-13)

The section links now use the "Nimbus Liquid Navbar" component (`src/components/ui/liquid-glass-navbar.tsx`, pasted from its author's snippet; only changes: a `label` prop for the landmark name, and the `any` casts replaced with real types so lint passes). A WebGL water shader draws the active drop (stretch, split into droplets on long jumps, cursor meniscus, tap ripples), with a CSS fallback when WebGL is missing. It is driven by the scroll-spy (`active` = index of the current section, -1 on case-study pages so no drop shows), `tone` follows the theme, and items are plain `<a href="#id">` so `TransitionProvider` still turns them into view-transition jumps. Desktop only (`md:`); below that the existing mobile menu stays, since the component hides labels on narrow screens and these items have no icons. Locale and theme toggles moved to a separate glass pill beside it (`.liquid-glass` + `GlassFilter` from the previous step). The bar no longer hides on scroll down; it only shrinks to 0.94 once scrolled. The component injects its CSS through a constant `<style>` string (no user input; CSP already allows inline styles). Not measured: Lighthouse impact of the always-running shader loop (it pauses off-screen and under reduced motion), Safari and Firefox rendering, light theme.

## Language and theme in the water style (2026-11-13)

On desktop (`md:` and up) the language and theme controls are two more `LiquidNavbar` instances beside the section pill: language (`EN` / `日本語`, drop on the current locale, selecting one routes to the other locale) and theme (sun / moon icons, drop on the resolved theme). Both move the drop at once and let the route or theme follow. Below `md` the compact glass pill stays (CSS switch for language, icon button for theme, menu), because three water pills would not fit a phone and the component hides labels there. New dictionary keys `toggles.languageName`, `toggles.light`, `toggles.dark` (EN and JA). Cost: three WebGL water shaders on desktop instead of one, each paused off-screen; not measured against the Lighthouse budget. Clicking the already-selected item does nothing (two-state selectors, not toggles). Checked in the browser: theme to light (tone follows), language to `/ja` (labels localized). Not checked: Safari, Firefox, keyboard arrows across pills.

## Language switch loader: tried, removed (2026-11-13)

A spinner (then a top progress bar) for the language switch was built and removed at the owner's request: the switch is fast enough (about 0.3 s in dev) that the loader only flashed. Reverted in the commit that follows `4bdc8b2`.

## Settings page: sign-in methods and sign-out (2026-11-14)

New `/admin/settings`: lists Google and GitHub as Authenticated (live session's provider), Connected (has signed in before), Not connected (with a Connect button) or Not set up on the server (allowlist env missing). Sign-out moved here from the sidebar, behind a confirm dialog. No Auth.js adapter, so "connected" is a small `admin_providers` collection (`_id` = provider, `connectedAt`), written in the `signIn` callback only after the allowlist check passes; a failed write never blocks a sign-in. Connect = `connectProvider` server action (`requireAdmin`, provider checked against a fixed list, fixed `redirectTo`), which starts that provider's OAuth flow; the allowlist still decides the outcome, so a foreign account cannot connect. No disconnect: the allowlist, not this list, controls access. The login page no longer shows the owner's name or avatar.

**Diff-scoped security review (inline)**: connect and sign-out are server actions behind Next's origin check; `connectProvider` rejects unauthenticated callers and unknown providers; nothing user-supplied reaches the DB or a redirect; the new collection holds no secrets or identifiers. Findings: none. Informational: `signOutAdmin` does not call `requireAdmin` (signing out an already signed-out client is harmless). Not covered: a live OAuth round trip for the second provider, and the page in the browser (needs the owner's session).

## Settings: disconnect a sign-in method (2026-11-14)

Reverses the "no disconnect" note above. Disconnect sets `disabled` on the provider's `admin_providers` doc and clears `connectedAt`. A disabled provider is refused in the `signIn` callback, and `requireAdmin` rejects sessions it issued (one extra store read per admin call; a store error fails closed). Last-method guard: `providerStatuses` marks a provider `removable` only when another configured, enabled provider is connected, and `disconnectProvider` re-checks it server-side, so the owner cannot lock themselves out. Disconnecting the method of the current session signs the owner out. Reconnecting runs `enable` then the normal OAuth flow; it counts as connected only after that sign-in succeeds. The env allowlist is unchanged and still the base rule: disconnect only narrows it.

**Diff-scoped security review (inline)**: new server action behind `requireAdmin`, provider name checked against a fixed list; revocation covers live sessions. Findings: none. Informational: two simultaneous disconnects could both pass the guard (single owner, tiny window); `requireAdmin`'s disabled check is not unit-tested because the store is null under test (the status logic is). Not covered: live OAuth round trip, the dialog in a browser.

## Navbar hydration mismatch with a stored light theme (2026-11-14)

Server HTML renders the nav with `tone="dark"` and the theme pill on "Dark" (the theme is unknown on the server), but with `light` saved in localStorage the first client render read `resolvedTheme === "light"`, so React reported a hydration mismatch on the three `LiquidNavbar` instances. Fix: `useResolvedTheme` in `navbar.tsx` returns `undefined` until hydration is done (`useSyncExternalStore` with a `false` server snapshot), so the first client render matches the server and the real theme applies right after. Trade-off: for light-theme visitors the nav's glass tone flips from dark to light one frame after hydration; the page itself is already themed by the `<html>` class. Display only, no input or data path; exempt from audit. Not checked in a browser with a light theme saved.

## In-page jumps are instant; reload starts at the top (2026-11-14)

Section jumps (navbar, hero button, pet, back to top) no longer run a view transition. The slide's new-page snapshot was taken before the target section's content had revealed, so it showed an empty section sliding in and the content popping in afterwards, which read as a flicker. Jumps now call `scrollInstant` and push the hash; the `data-vt-dir` plumbing and `vt-drop` CSS were removed. Route changes between pages keep the transition. A page reload (`PerformanceNavigationTiming.type === "reload"`) clears the `#hash`, scrolls to 0 and briefly disables scroll restoration, then restores it to `auto` so back/forward keep their position. Links opened fresh with a hash still go to the section. Display and navigation only, no input or data path; exempt from audit. Observed: on a page that has not finished loading, Education's pinned track grows by one viewport after first paint, so a jump made in that window lands one screen short; once settled it lands exactly. Not fixed.

## Projects no longer collapses while its carousel loads (2026-11-14)

Symptom: in light theme, going to Education or Contact right after a load showed a dark flash. Cause: `Projects` loaded the GSAP carousel with `next/dynamic` and no loading state, so once the page went idle the placeholder was removed and the section rendered nothing (measured 1 px, down from 3995 px) for about 300 ms until the chunk arrived. Every section below shifted up by about 4000 px, scroll was dragged to 6701, and Education's stack dim overlay (`bg-black`, 0.55) flashed on over a light page. Fix: `projects.tsx` imports the carousel by hand after idle and keeps the same-height placeholder until it is ready. Measured before and after on a reload: page height min 6428-equivalent collapse (7469) before, 10680 after; reload then Education: scroll 8902 steady and Education dim 0 throughout (before: scroll 6701 and dim 0.55). Still open: Education's own pinned track grows from 769 px to 1551 px once, about 360 ms after load, so a jump made in that window can land short. Layout only, no input or data path; exempt from audit.

## Back to the original navbar; welcome screen with asset preloading (2026-11-14)

**Navbar:** the Waterline water pills and the Liquid Glass surface are removed (`liquid-glass-navbar.tsx`, `glass-filter.tsx`, `glass-math.ts` and its test, the `.liquid-glass*` CSS, and the unused `toggles.languageName/light/dark` strings). The navbar is the original single pill (`bg-card/70`, border, `backdrop-blur-sm` = 8 px, sliding `nav-pill`, mobile sheet on `bg-popover`). Kept from the later work: the bar stays fixed (it only shrinks to 0.94 on scroll), the EN/JP switch replaces the old language link, the hydration-safe theme hook, and the dynamic `site-nav` view-transition name (a permanent name makes the bar a backdrop root and the blur sees nothing). All of it is in git history (`9e56088`, `491e28a`, `007febd`).

**Welcome screen** (`components/welcome.tsx`, `preload.ts`): shown on every full document load, server-rendered so the page never flashes beneath it (hidden by a `noscript` rule when scripts are off). While it shows, it waits for the fonts, the carousel chunk, every image on the page (lazy ones switched to eager) and prefetches the case-study routes, with a progress bar driven by the count of finished items (`settleAll`, a failure counts as done). It always leaves after 8 s, shows for at least about 1.4 s, then lifts away like the stacked sections. A module flag keeps it from reappearing when a language switch remounts the layout; reduced motion gets a short fade. Page scroll is locked while it shows (`html.welcome-lock`). Measured in the browser: 30 of 30 images loaded and none lazy when it left, language switch did not show it again. Display only, no input or data path; exempt from audit. Cost to watch: a first visit now waits about 1.4 s or the asset load, whichever is longer, before the page is usable; Lighthouse was not re-run, and an overlay that covers the LCP element may change that metric.

## Welcome text in the manager; no fade-in on arrival after a jump (2026-11-14)

**Welcome screen** now shows only the welcome text and a thin progress bar. The text is content: `hero.welcome` (localized, EN required, 120 max), edited as "Welcome screen" at the top of the Hero tab. It has a schema default ("Welcome" / "ようこそ") so drafts and published versions saved before it existed still parse (test in `schema.test.ts`). The layout reads it through `getContent()`, so the admin preview shows the draft text. React renders it as text; no HTML sink.

**Flicker on Contact, and the same class of bug elsewhere.** Measured per frame after a navbar jump:
- Contact's stack dim overlay was 0.36 on the first frame: `StackSection` cached the scroll offset where the next section starts covering it, and that cache went stale when sections above changed height after load. Progress is now read from the live position of the section's end marker on every scroll (`1 - endTop / innerHeight`), so it cannot go stale. Checked: dim 0.2749 against an expected 0.275 with Experience half covered.
- Content wrapped in `Reveal` starts at opacity 0 and fades in when it enters view, so an instant jump landed on an empty or half-empty section. Contact (all content), Skills (2 groups at opacity 0 for about 300 ms) and About/Experience had it. Contact no longer uses `Reveal` (rewritten into `ContactLinks` and `SiteFooter`). For the others, `jumpTo` calls `markJump()`: for 700 ms `html[data-jumping]` forces `[data-reveal]` visible in CSS (so the first frame already shows content), and `Reveal`'s variant resolves to an instant transition while the flag is fresh. Reveals reached by ordinary scrolling still fade up.
- Strict check, fresh load per section, faded elements in the landing view at 0, 40 and 300 ms: About, Skills, Experience, Education, Contact all "none"; every section lands exactly on its marker with dim 0 from the first frame. Projects carousel's inactive slides are hidden by design and were excluded. Skills' level bars still grow on arrival (decorative, not content).
Display only apart from the schema field; not covered: Safari and Firefox, and the real-browser feel (the pane renders frames on demand).

## Sections fill the screen; phone QR in the navbar (2026-11-14)

**Section size:** `StackSection` sets `w-full` and a minimum height of one screen plus the stack overlap: `100svh + 2rem` for the first section and `100svh + 4rem` for the rest (each later section overlaps the previous by 2rem via `-mt-8`, so a section exactly one screen tall showed the next one's top). Checked at 1440×1200 and 375×812: after landing on each section the next one starts at or below the bottom edge.

**Phone QR:** a phone button in the navbar (desktop only, `md:` and up) opens a popover with a QR code of the current page (`origin + pathname`, without the `#section`) and the site icon in the middle. New dependency `qrcode-generator` 2.0.4 (MIT, no dependencies) for the module matrix only; the drawing is our own SVG (`qr.ts`, `qr-code.tsx`): round dots, rounded corner finders, rounded alignment patterns, logo zone of 22% at error correction H. Alignment patterns are placed from the spec table (`alignmentCenters`): drawn as round dots, jsQR could not decode any size, so they are drawn as solid rounded squares. Always dark on white (inverted codes fail in some readers). Verification: rendered with sharp and decoded with jsQR for versions 3–13 at 200 and 400 px, all site-length URLs (v3–v8) decode at both; 90+ character URLs fail at 200 px only, and the popover draws the code at 224 CSS px (448 device px on retina). The live popover was also decoded from a browser screenshot (`http://localhost:3000/en`). Escape and outside-click close it and return focus to the button. In `next dev` the code is a localhost address, which a phone cannot open; testing on a phone against the dev server would need the LAN address and a dev CSP without `upgrade-insecure-requests` (not done). `npm audit --omit=dev`: 0. No input or data path.

## Phone QR on the LAN, projects switch on small screens, fluid Education cards (2026-11-14)

**QR in development:** on `localhost` the QR now encodes the machine's LAN address (`devLanOrigin()` in `lib/lan-address.ts`: first private RFC 1918 IPv4, development only, null in production, unit-tested), so a phone on the same Wi-Fi opens the dev server. Two dev-only config changes make the page actually load there: the CSP drops `upgrade-insecure-requests` in development (it upgraded the phone's `http://<ip>` asset requests to https), and `allowedDevOrigins` lists the LAN IPv4 addresses so Next serves its dev scripts to that origin. Production CSP and headers are unchanged. Checked: QR text `http://192.168.0.103:3000/ja`, decoded from a screenshot; `http://192.168.0.103:3000/en` returns 200 without the upgrade directive.

**Projects switch:** below 640 px the carousel reserved a fixed 110 px for the header, but the header (title plus wrapped switch) was about 230 px, so the phone mockup was drawn over the switch. The header now sits in normal flow above the stage at that size, the switch is smaller below `sm`, and the labels lost "· さくら会" ("Professional" / "業務"), so the switch fits beside the title. Measured at 375×812: switch bottom 148 px, stage top 160 px. The navbar at 768 px squeezed the EN/JP switch to "ENJP"; links use `px-3` below `lg` and the switch and icon buttons are `shrink-0` (switch 80 px, no overflow at 768, 1024, 1440).

**Education cards:** each card is a size container and the degree title is `clamp(1.25rem, 9cqi, 2.25rem)` (school line `clamp(0.875rem, 4.5cqi, 1rem)`), so type follows the card width instead of the screen; padding steps p-6/p-8/p-10; `overflow-wrap:anywhere` is the last resort. Before: "B.Tech, Electronics & Telecommunication" overflowed at 375 and 768. After, EN and JA at 375, 768, 1024, 1440: every card fits (title 22.5 → 21.7 → 29.5 → 36 px).

Security note (inline review): the LAN address is only computed when `NODE_ENV === "development"` and never reaches production HTML; the CSP relaxation and `allowedDevOrigins` are gated on the same flag. No findings.

## Projects card fits short phones (2026-11-14)

Galaxy S24 (360×780, about 690 tall with Chrome's address bar): the phone stage stacked header 202 + image 166 + title 118 + card 317 = 803 px into 690, so the overview card lost its bottom 139 px. Below 640 px the stage is now a flex column: header, project title (scaled to 0.62, 86 px) and card keep their height, and the image takes what is left (`flex:1`, `aspect-ratio:1`, capped at its old size), so the card can no longer be pushed off screen. On phones the card drops the decorative number badge and shows 3 description lines; the projects header uses less top padding on screens under 620 px tall. The column is declared on `.dsh-root` itself (a container query cannot style its own container); on desktop every child of the root is absolutely positioned, so it has no effect there (checked: canvas, card, header still absolute at 1280×800). Measured, card bottom to screen bottom: 360×690 14 px, 360×780 90, 375×667 24, 390×844 195, 320×568 14; all seven projects in Japanese at 360×690: 14 px each. Display only.

## The last section never recedes (2026-11-14)

Owner's phone screenshot at the bottom of Contact: grey strips at the right and bottom edges. Contact still ran the stack recede (scale toward its top edge, plus the black dim overlay) with progress `1 - endTop / innerHeight`. On a phone the address bar collapsing changes `innerHeight` under the page, progress went above 0, Contact scaled down, and Education behind it (dimmed to 0.55) showed through at the right and bottom. Nothing ever covers the last section, so `StackSection` takes `last` and skips the recede and the overlay; the page passes it for Contact. Checked at 392 px wide after changing the height from 740 to 820 px: Contact transform `none`, no overlay. The blurred pill in the same screenshot is the pet's speech bubble, unchanged. Display only.

## Browser bar colour; pet steps aside on phones in Projects (2026-11-14)

Checked in the iOS Simulator (iPhone 17 Pro, Safari) against the dev server.

**theme-color:** the page set none, so Safari tinted its bars itself (black under the toolbar in light theme). The layout now declares `themeColor: "#141414"` (the default dark theme), and `ThemeColor` (client, inside the theme provider) sets `<meta name="theme-color">` to the body background whenever the resolved theme changes. It reads one frame later: as a child of next-themes its effect runs before the theme class is on `<html>`, so the first version read the old colour. A media-query theme-color was not used because the theme is a class the visitor toggles, not the system setting. Verified: the meta reads `rgb(20, 20, 20)` in dark and `rgb(233, 228, 216)` in light; in Safari the top and bottom bars match after a load in either theme. After a live toggle Safari updates the top bar at once but keeps the collapsed bottom strip's old colour until the next load (Safari behaviour; not worked around).

**Pet on phones:** below 640 px the projects stage fills the screen down to its card, so the pet and its tip covered the card. There the pet fades out (`opacity-0`, `aria-hidden`, not focusable, no tip) while Projects is the active section and comes back on the next one. Desktop unchanged. Verified in the simulator: Projects card fully clear, pet back on About.

## Navbar: logo first, ring-2; phones get a logo button (2026-11-14)

Desktop (`md:` and up): the pill starts with the site icon (links to Home, 36 px) and its edge is `ring-2 ring-border` instead of a 1 px border (measured box-shadow `0 0 0 2px rgb(210 203 187)` plus the drop shadow). Phones: the pill is gone; the site icon sits alone at the top right in a round `ring-2` button (the ring turns coral while open). It opens the existing sheet, which now lists the sections and, under a divider, the EN/JP switch and the theme toggle (passed in as children). Escape, outside tap and focus return are unchanged. Checked in the iOS Simulator (iPhone 17 Pro, Safari): menu opens from the logo, theme toggles to dark, JP routes to `/ja`.

## New app logo (2026-11-14)

The owner's illustrated avatar (`/Users/axdx/Desktop/avatar/logo.png`, 1254×1254 PNG, 1.4 MB) is the app logo. It was resized with sharp to 256×256 (sharp at the 36–40 px it is shown, up to 3× screens) and encoded as WebP q85: `src/assets/logo.webp`, 8 KB. Used in the desktop navbar, the phone logo button, the QR centre and the admin sidebar (all previously the 64 px `app/icon.png`). The QR still decodes with it (from a browser screenshot: `http://192.168.0.103:3000/en`). The favicon (`src/app/icon.png`) is unchanged: a favicon is not reliably supported as WebP, and replacing it was not asked for.
Follow-up (same day, owner's request): the favicon and the iOS home-screen icon now use the same avatar. `src/app/icon.png` 64×64 PNG, round (circular alpha mask, transparent corners; 8.5 KB) and `src/app/apple-icon.png` 180×180 PNG (19.6 KB), both generated with sharp from the original. They stay PNG because browsers and iOS do not reliably accept WebP for these. The home-screen icon stays square: iOS applies its own rounded mask and fills transparent corners with black. Served: `/icon.png` and `/apple-icon.png` both 200 `image/png`.

## Skill bars visibly fill (2026-11-14)

Owner: "the skills section does not show the skill level bar animation". The animation did run, but unseen: the bars started together with their group's fade-in (`Reveal`, 0.6 s) and used a strong ease-out, so at 300 ms the group was 94% visible and the bar already 84% full. The bars now wait 0.35 s (+0.06 s per row) and fill over 1.1 s with an ease-in-out curve. Measured on scroll-in: group fully visible at 400 ms with the bar still at 0, then the bar fills from 500 ms to 1400 ms. Under reduced motion Motion skips the scale animation and bars show full (unchanged). Display only.
Follow-up (iOS Simulator, Safari): the bars never filled at all. Each bar observed itself with `whileInView`, but it starts at `scaleX(0)`: a zero-width box, which WebKit never reports as intersecting (Chrome does). The trigger moved to the track (`role="meter"`, always full width), which now owns `initial="empty"` / `whileInView="full"`; the bar follows through variants with the same delay and easing. Checked: Safari fills about 2 s after a jump to Skills; Chrome bar scale 0 at 200 ms, 0.07 at 700 ms, 0.77 at 1100 ms, 1 by 1800 ms.

## Black frame on section jumps in Safari (2026-11-14)

iOS Simulator (Safari, dark theme): right after a section jump (menu, hero buttons, short or long) one frame was almost black except the fixed header and pet. Pixel colour gave it away: rgb(4,4,4) on a jump to Skills and about rgb(9,9,9) on a jump to Projects, against a page background of rgb(20,20,20). That is the background under one (20 × 0.45 ≈ 9) or two (≈ 4) of the stack's black dim overlays at 0.55. A solid overlay is composited at once, but Safari had not yet painted the target section's content, so the fully covered sections' overlays showed on their own: a black flash (a dark one in light theme, matching the earlier "blackout" report). A fully covered section is invisible anyway, so the overlay is now `visibility: hidden` unless the section is partly covered (0 < progress < 1). After the change the same jump's intermediate frame measured rgb(20,20,20): the page colour, no black. Safari still shows one unpainted (page-coloured) frame in the simulator; not addressed. Checked in Chrome: half-covered Experience overlay visible at 0.275, fully covered Home and uncovered Education hidden.

## Deploying on Render (2026-11-14)

`render.yaml` is a Render Blueprint: one Node web service, region singapore, `npm ci && npm run build`, `npm start` (Next reads `$PORT`), health check `/robots.txt`, Node 22, auto-deploy from `main`. Secrets are not in the file: `AUTH_SECRET` and `CONTACT_HASH_SECRET` are generated by Render, the rest are `sync: false` (entered once in the dashboard). `AUTH_TRUST_HOST=true` because Auth.js runs behind Render's proxy; `SITE_URL` must be the public URL. Plan is `free` (sleeps after 15 min idle, about a minute to wake); `starter` keeps it up. Production build checked first in a separate worktree (so the dev server's `.next` was untouched): build passes (34 pages, home first load 175 kB) and `next start` served `/en`, `/ja`, a case study, `/admin/login`, `/icon.png`, `/robots.txt` with 200, `/` → `/en`, CSP and HSTS present. Dev-only config (LAN `allowedDevOrigins`, CSP without `upgrade-insecure-requests`) is gated on `NODE_ENV` and inactive in production. Not covered: a real deploy, MongoDB Atlas network access from Render, the OAuth round trip on the Render URL.

Follow-up (first live deploy, https://omdhakulkar.onrender.com): `omdhakulkar` replaced `dotme` as the service name because `dotme.onrender.com` belongs to another Render user (onrender.com names are global). Render logs showed `UntrustedHost` on every `/api/auth/*` request and server-side sign-in calling `https://localhost:10000/api/auth/signin/google` (TLS error: Render's internal port is plain http). The Blueprint now asks for `AUTH_URL` (same value as `SITE_URL`) instead of `AUTH_TRUST_HOST`: in `@auth/core` an `AUTH_URL` also sets `trustHost`, and `next-auth` rewrites the request origin to it, which fixes both.

## Search Console verification file (2026-11-14)

Both onrender.com addresses showed as flagged in Google's Safe Browsing site status (status 3 with an unsafe flag; example.com reads 1), which is what Chrome's "Dangerous site" warning on the GitHub sign-in was. Lifting it needs a review request in Google Search Console, which first needs ownership verification. The site serves Search Console's "HTML file" method: `next.config.ts` rewrites `/google<code>.html` to `app/api/site-verification/[file]`, which answers `google-site-verification: <name>` only when the name equals `GOOGLE_SITE_VERIFICATION_FILE`, and 404 otherwise (including when unset). A file rather than the meta tag because `/` is a redirect to `/en`. The middleware already skips paths with a file extension, so the file is not redirected. Tests: configured name served with the exact content; other names and an unset variable return 404. Checked in dev: the rewrite reaches the handler; other `.html` paths and `/en` unaffected. Security: only the configured name is echoed; request input is never reflected.

Also on this date: Google sign-in on the live site was refused because `admin_providers.google` had `disabled: true` (set by Settings → Disconnect during local testing; dev and production share the `portfolio` database). With the owner's approval it was set back to `disabled: false` directly; after the next sign-in both providers show connected.

## Login page without provider branding until asked (2026-11-14)

Search Console's issue is "Deceptive pages" with no sample URLs (whole site). The likely trigger is the login page: on a new free-hosting address, "Continue with Google / Continue with GitHub" with brand logos is the shape of a phishing page. `/admin/login` now serves only "Portfolio manager" and a plain "Sign in" button; the provider buttons (`sign-in.tsx`, client) exist only after that click and are built in the browser. The server action moved to `login/actions.ts` (`signInWith`) and checks the provider name against the fixed list, since a client component now calls it. Checked: the served HTML (including Next's page data) contains no "Continue with", "Google", "GitHub" or logo data URI; after the click both buttons appear with focus on the first; Google's button reaches accounts.google.com with the right callback. Whether this changes Google's verdict is a guess about its classifier; the review request stays the main path. Security: no change to who can sign in (allowlist and provider checks in `auth.ts` unchanged).

## Production database; icon search and upload; admin theme switch (2026-11-14)

**Separate production database.** `portfolio` was copied to `portfolio_prod` on the same Atlas cluster (all 8 collections with matching counts: content draft and versions, 84 GridFS image files and chunks, tracked repos, sign-in providers, the inbox message, rate limits; every index with its options, including the TTL on rate limits and the unique index on image chunks). The copy script read the source only and refused a non-empty target. Render switches to it with `MONGODB_DB=portfolio_prod`; local `.env` stays on `portfolio`, so local testing can no longer change the live site (as happened with the Google sign-in flag).

**Icons.** An icon value is now `^(img:[0-9a-f]{24}|[a-z0-9][a-z0-9-]{0,62})$`: one of the 29 original keys (still resolved from their bundled SVGs, so saved content is unchanged), any of the 7,678 icons in the installed `@thesvg/icons` catalog, or an uploaded image. `content/icon-catalog.ts` builds the search index from each file's header comment and extracts an icon's SVG (single-colour variant first) with fixed patterns: the package's code is never executed or bundled (bundling 7,600 modules would bloat the server build). `iconMaskFor` turns a value into a CSS mask; uploaded icons use `/media/<id>?s=thumb`, and `imageIdsIn` now includes them, so publish checks they exist and cleanup keeps them. Save and publish reject names that exist nowhere (`unknownIcons`). Admin: `IconField` (search with previews, upload, "No icon") replaces the dropdown; `searchIcons` and `iconPreview` are owner-only server actions taking plain names only (max 40 characters). Uploads reuse the screenshot pipeline (JPEG/PNG/WebP, decoded and re-encoded; WebP keeps transparency); the field asks for a transparent PNG/WebP since the icon is drawn from the image's alpha. Checked in the editor: "postgres" returns 6 drawn results, the current icon previews; nothing was saved.

**Admin theme.** The admin root no longer hard-codes `class="dark" data-theme="dark"`; `next-themes` sets both (HeroUI reads either), default dark, sharing the public site's stored preference. A "Light theme" / "Dark theme" button sits in the sidebar. Checked: switching sets `light` / `data-theme="light"` and back.

**Security review (inline, diff-scoped):** new server actions call `requireAdmin` and validate input; the catalog builds file paths only from names matching the slug pattern (no `/`, `.` or `..`), so no path traversal; icon SVGs come from the installed package and are used only as CSS mask images (data URIs), never inserted as markup; uploaded icons go through the existing upload checks and are served only as images; `img:` references accept a 24-hex id only. Findings: none. Not covered: an end-to-end icon upload (it would have stored an image in the dev database), the live Render deploy.

## Upload limit 4 MB, for Vercel (2026-11-14)

Moving hosting from Render (free instances sleep after 15 minutes and show a loading page for about a minute) to Vercel. Vercel functions reject request bodies over 4.5 MB, so the 8 MB screenshot limit would fail there with a platform 413 before our route ran. `LIMITS.bytes` is now 4 MiB; with the 64 KB multipart allowance the largest accepted body is 4,259,840 bytes. A test pins that sum under 4.5 MB. The editor's client-side check and messages say 4 MB. Images are re-encoded to WebP at 1600 px, so stored images are unchanged; only very large originals now need resizing before upload.

**Security review (inline, diff-scoped):** only a lower size bound changed; the bounded reader, origin and admin checks, and decode/re-encode are unchanged. Findings: none. Not covered: the Vercel deploy itself (done by the owner in Vercel's dashboard).

## Hosting moved to Vercel (2026-11-14)

The Render service is deleted; the site runs at `https://omdhakulkar.vercel.app` (Vercel Hobby; function region to match the Atlas cluster, set in Vercel). `render.yaml` is removed. Auth.js detects Vercel itself, so `AUTH_URL` is not needed; `SITE_URL` is the Vercel address. The earlier Render notes above (`AUTH_URL`, the `localhost:10000` failure) describe the old host only. Checked on the live site: `/` redirects, `/en`, `/ja`, a project page, `/admin/login` and `/robots.txt` return 200; pages are served from Vercel's cache.

## Database moved to Tokyo (2026-11-14)

The Atlas M0 cluster had been created in Mumbai by mistake; an M0's region can't be changed, so a new M0 in AWS Tokyo (ap-northeast-1, separate Atlas project) holds both `portfolio` and `portfolio_prod`. The copy read the Mumbai cluster only, refused non-empty targets, streamed documents in batches and recreated every index with its options. Checked: all 16 collections have matching document counts and index sets (including the `rate_limits` TTL and the unique GridFS chunk index), and a SHA-256 over each collection's documents in `_id` order is identical on both clusters. Vercel functions move to `hnd1` (Tokyo) with the new `MONGODB_URI`; the Mumbai cluster is deleted only after the live site is checked against Tokyo.

## Sitemap (2026-11-14)

`/sitemap.xml` (`app/sitemap.ts`) lists `/en`, `/ja` and every published project under both locales, each with `hreflang` alternates; `robots.txt` now names it. It reads published content only (`getPublishedContent`, tagged `content`), so drafts never appear and a publish refreshes it. `SITE_URL` handling moved to `lib/site-url.ts`, shared by the layout's `metadataBase`, the sitemap and robots. Checked: tests for the URL list, alternates and the robots line; the local dev server serves the XML with all published projects.

**Security review (inline, diff-scoped):** public, read-only route listing pages that are already public; no admin or API paths; slugs are schema-restricted to `[a-z0-9-]`, so no markup or path injection in URLs. Findings: none. Not covered: the live deploy until Vercel rebuilds.

## Icon catalog missing on Vercel (2026-11-14)

Saving the GSAP skill on the live admin failed with `icon: No icon named "gsap"`. Cause: `content/icon-catalog.ts` reads `node_modules/@thesvg/icons/dist/*.cjs` through a path built at run time (`process.cwd()`), which Next's file tracing can't follow, so deployed functions contained none of the files; `iconSvg` turned the missing file into "unknown". Render ran the full project directory, which hid this. Confirmed with production builds: without an include, the admin and home-page traces list 0 icon files; with `outputFileTracingIncludes` they list all 7,679, `gsap.cjs` included. Next matches include keys with picomatch `contains`, so a key can't be scoped to some routes (`/app/admin` also matched `/app/media/[id]`); one `/**/*` key covers all routes, adding about 51 MB of text per function against Vercel's 250 MB limit (the traced app code itself is about 2 MB). A smaller alternative, extracting the 14 MB of SVGs at build time, was left until size matters. A test checks the include with Next's own matcher and route names.

**Security review (inline, diff-scoped):** build configuration only; the included files are the same package's generated files the catalog already reads as text (never executed), and lookups still accept only names matching the slug pattern. Findings: none. Not covered: the live save, until Vercel redeploys.

## 753 catalog icons unusable (2026-11-14)

The SVG extractor required the template literal to start with `<svg`, but 753 icon files (all AWS service icons, Authy, Apache ZooKeeper, …) start with an `<?xml …?>` declaration. Those showed up in search but had no preview and were rejected on save. The pattern now skips leading whitespace, XML declarations, comments and a doctype, and still keeps only the `<svg>…</svg>` element. `types.cjs` (a package helper) is no longer listed as an icon. A test checks that every catalog entry yields an SVG: 7,677 of 7,677.

Icons stay single-colour by design: chips draw the SVG as a CSS mask filled with the theme colour, so a full-colour logo becomes its silhouette. Showing brand colours would mean drawing the SVG as an image instead; not done.

**Security review (inline, diff-scoped):** extraction still runs fixed patterns over the package's files as text, never executes them; the leading-markup alternatives start with distinct characters, so no catastrophic backtracking; output is used only as a CSS mask data URI, never inserted as markup. Findings: none. Not covered: the admin search UI in a browser (needs sign-in).

## Icon picker: selected ring and scrollbar (2026-11-14)

The selected result's `ring-1` is drawn outside its button, so the scrolling results list clipped it at the top and bottom; it is now `ring-inset`. The list uses a new admin utility, `custom-scrollbar` (`admin.css`): thin, no track, a thumb in the text colour at 22% (40% on hover), so it fits both themes; `pr-1` keeps the thumb off the last column. Checked in Chrome: the Claude Code result shows its full ring; a long list ("aws") shows the thin thumb in dark theme. Seen while checking: AWS service icons draw as solid squares, because each has a filled background shape and the single-colour mask keeps only the outline. CSS-only change; no security surface.

## Full-colour icons (2026-11-14)

The owner can now pick icons in their own colours. The stored value takes an optional `color:` prefix (`color:aws-amazon-athena`, `color:react`, `color:img:<id>`); `ICON_REF` accepts it once, before a name or an uploaded image. `iconFor(ref)` (replacing `iconMaskFor`) returns `{ url, color }`: plain icons are drawn as before, a CSS mask filled with the text colour; colour icons are drawn as a background image of the full-colour SVG (catalog order `color` → `default` → `mono`; original keys use their main SVG) or of the uploaded image. One component, `IconGlyph`, draws both and replaces four copies of the mask markup (hero chips, skills, socials, admin picker). The picker has a "Full colour" switch: it previews results in colour and rewrites the current value's prefix. `imageIdsIn` and `unknownIcons` read the prefix, so colour uploads are kept by cleanup and unknown colour names are refused on save. Existing content is unchanged (no prefix means single colour).

Also fixed: an icon name equal to an `Object.prototype` key (`constructor`) passed the `in ICONS` check; lookups now use `Object.hasOwn`. Checked in Chrome: with "Full colour" on, AWS results and the Claude Code preview show their brand colours; nothing was saved.

**Security review (inline, diff-scoped):** colour SVGs come from the installed package and are used only as CSS background images (data URIs), where SVG cannot run scripts or load other resources, and are never inserted as markup; uploaded icons stay re-encoded raster images; the stored value is still validated by `ICON_REF` on save and in `iconPreview`; the prototype-key lookup is closed with a test. Findings: none open. Not covered: a published page with a colour icon (needs a draft save and publish), Safari rendering.
