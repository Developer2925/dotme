# Phase 1 — Foundation Implementation Plan

> **For agentic workers:** Executed inline (user CLAUDE.md: no agents by default). Steps use checkbox syntax.

**Goal:** Running Next.js site with the user's tokens, dark/light toggle, `/en` + `/ja` routing, section shells, and the fluid floating navbar.

**Architecture:** App Router with `[locale]` as the root layout segment; middleware redirects locale-less paths using `Accept-Language`. Dictionaries are plain TS objects typed from `en.ts`, so a missing JA key is a type error and a test failure. Navbar logic that can be pure (locale pick, scroll-direction state) lives in small functions with Vitest tests; Motion handles the pill indicator (`layoutId`) and hide/show.

**Tech Stack:** Next.js 15, React 19, TypeScript, Tailwind v4, Motion, next-themes, Vitest.

---

## File map

| File | Responsibility |
|---|---|
| `src/app/globals.css` | Tailwind import, user tokens, base styles |
| `src/app/[locale]/layout.tsx` | `<html lang>`, fonts, ThemeProvider, Navbar |
| `src/app/[locale]/page.tsx` | Section shells with ids: hero, about, projects, skills, experience, contact |
| `src/middleware.ts` | Redirect `/…` → `/{locale}/…` |
| `src/i18n/config.ts` | `locales`, `defaultLocale`, `isLocale`, `pickLocale` |
| `src/i18n/dictionaries/en.ts`, `ja.ts` | UI strings; `ja` typed as `Dictionary` |
| `src/i18n/get-dictionary.ts` | Locale → dictionary |
| `src/components/theme-provider.tsx` | next-themes wrapper (client) |
| `src/components/navbar/navbar.tsx` | Floating pill, active indicator, toggles, mobile sheet |
| `src/components/navbar/scroll-state.ts` | Pure `nextNavState(prev, y)` |
| `src/components/navbar/use-active-section.ts` | IntersectionObserver → active section id |
| `next.config.ts` | Security headers |

## Task 1: Scaffold

- [ ] `npx create-next-app@15 . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --no-turbopack` (folder already has `docs/`, `public/`, `.gitignore`; move them aside if the CLI refuses, restore after).
- [ ] `npm i motion next-themes` and `npm i -D vitest`.
- [ ] Add `"test": "vitest run"` to `package.json`.
- [ ] `npm run build` → succeeds. Commit `chore: scaffold next app`.

## Task 2: i18n config (TDD)

- [ ] Test `src/i18n/config.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { isLocale, pickLocale } from "./config";

describe("pickLocale", () => {
  it("defaults to en with no header", () => expect(pickLocale(null)).toBe("en"));
  it("picks ja when preferred", () => expect(pickLocale("ja,en;q=0.8")).toBe("ja"));
  it("matches region variants", () => expect(pickLocale("ja-JP")).toBe("ja"));
  it("respects q order", () => expect(pickLocale("ja;q=0.3,en;q=0.9")).toBe("en"));
  it("falls back on unsupported", () => expect(pickLocale("fr-FR,de")).toBe("en"));
});
describe("isLocale", () => {
  it("accepts known", () => expect(isLocale("ja")).toBe(true));
  it("rejects unknown", () => expect(isLocale("fr")).toBe(false));
});
```

- [ ] Run `npm test` → FAIL (module missing).
- [ ] Implement `config.ts` (parse header, sort by q, first supported primary tag).
- [ ] Run → PASS. Commit.

## Task 3: Dictionaries (TDD)

- [ ] Test `src/i18n/dictionaries.test.ts`: recursive key list of `en` equals that of `ja`; no empty strings.
- [ ] Implement `en.ts` (nav labels, theme/lang toggle labels, section headings, hero placeholder) and `ja.ts: Dictionary`.
- [ ] PASS. Commit.

## Task 4: Middleware + layout + tokens

- [ ] `middleware.ts`: skip `_next`, `api`, files with extensions; if first segment not a locale → 307 to `/${pickLocale(accept-language)}${path}`.
- [ ] `globals.css`: user palette verbatim (`:root`, `.dark`, `@theme inline` with colour/font tokens only), `@custom-variant dark (&:where(.dark, .dark *));`, body bg/fg, `scroll-behavior: smooth` unless reduced motion.
- [ ] Layout: `next/font/google` Inter, Playfair Display, JetBrains Mono → CSS vars; `generateStaticParams` for both locales; `notFound()` for unknown locale; ThemeProvider (`attribute="class"`, `defaultTheme="dark"`, `enableSystem={false}`).
- [ ] Page: six `<section id>` shells with dictionary headings.
- [ ] Browser: `/` redirects; `/ja` shows JA; theme persists on reload with no flash.

## Task 5: Navbar (TDD for scroll state)

- [ ] Test `scroll-state.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { nextNavState, initialNavState } from "./scroll-state";

describe("nextNavState", () => {
  it("visible and expanded at top", () =>
    expect(nextNavState(initialNavState, 0)).toEqual({ y: 0, hidden: false, compact: false }));
  it("hides scrolling down past threshold", () =>
    expect(nextNavState({ y: 300, hidden: false, compact: true }, 400).hidden).toBe(true));
  it("shows scrolling up", () =>
    expect(nextNavState({ y: 400, hidden: true, compact: true }, 380).hidden).toBe(false));
  it("ignores jitter under 8px", () =>
    expect(nextNavState({ y: 400, hidden: true, compact: true }, 396).hidden).toBe(true));
  it("never hides near top", () =>
    expect(nextNavState({ y: 40, hidden: false, compact: false }, 90).hidden).toBe(false));
});
```

- [ ] Implement pure function (compact when y > 120; hide only when y > 160 and delta > 8 down; show on delta > 8 up).
- [ ] Navbar: fixed top-centre pill, links to `#id` sections, Motion `layoutId="nav-pill"` behind active link, `animate={{ y: hidden ? -100 : 0 }}`, compact = smaller padding; theme + locale toggles; mobile (<768px) menu button → animated sheet; `aria-current`, focus-visible rings, Escape closes sheet; reduced motion → no transforms.
- [ ] Browser check desktop + 375px, both themes. Commit.

## Task 6: Headers + audit

- [ ] `next.config.ts` headers: CSP (`default-src 'self'; script-src 'self' 'unsafe-inline'` in prod — Next inline bootstrap needs it until nonces are added; `style-src 'self' 'unsafe-inline'`; `img-src 'self' data:`; `font-src 'self'`; `frame-ancestors 'none'`), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.
- [ ] `npm test`, `npm run lint`, `npm run build` green.
- [ ] Security audit (diff-scoped, inline). Record findings in `docs/decisions.md`. Commit.
