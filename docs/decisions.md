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
