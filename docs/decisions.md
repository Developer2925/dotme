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
