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
