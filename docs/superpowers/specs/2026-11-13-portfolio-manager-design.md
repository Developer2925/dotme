# Phase 8 — Portfolio Manager: Design

Status: approved 2026-11-13. Builds on `2026-11-13-portfolio-design.md` (phases 1–7, shipped at `4ea881a`).

## 1. Goal

A private `/admin` screen where the owner edits every piece of portfolio content, adds and removes items and custom fields in any section, publishes changes without a redeploy, reads contact messages, and chooses which `Developer2925` repositories feed the Activity dashboard.

## 2. Decisions (locked with the owner)

| Topic | Decision |
|---|---|
| Field model | **Core + custom fields.** Every existing typed field is editable; items can be added, removed, reordered. Each section and each item also carries a list of custom fields rendered by one generic `Details` block. Core fields cannot be deleted or retyped. |
| Who signs in | Google `omdhakulkar2925@gmail.com` (verified email) **or** GitHub `Developer2925` (matched by numeric user id). Everyone else: 403. |
| Publishing | Draft → Publish. Last 10 published versions kept; one-click rollback. |
| Images | Out of scope. Images stay in `public/`. Upload is a possible phase 9. |
| GitHub accounts | `Developer2925` only. No other owners, no orgs. |
| UI kit | HeroUI v3 (React Aria, Tailwind v4), admin only. Docs via the `heroui-react` MCP. |
| Storage | MongoDB (existing Atlas cluster, `MONGODB_DB`). Rejected: git-backed CMS (repo-write token on server, slow publish), headless CMS (new vendor). |

## 3. Architecture

```
src/app/
  [locale]/...            public site (unchanged layout; reads getContent())
  admin/                  separate root layout, HeroUI CSS imported here only
    layout.tsx            auth gate (redirects to /admin/login)
    login/page.tsx        Google + GitHub buttons
    page.tsx              dashboard: draft status, publish, last versions
    [section]/page.tsx    editor per section (hero, about, projects, skills,
                          experience, education, contact)
    repos/page.tsx        tracked repositories
    inbox/page.tsx        contact messages
    versions/page.tsx     history + rollback
    preview/[locale]/     draft preview of the full public page
  api/auth/[...nextauth]/route.ts
src/lib/
  auth.ts                 Auth.js config + isAllowed(profile)
  content/schema.ts       zod schemas for every section + CustomField
  content/store.ts        Mongo draft/version store (interface + mongo impl + memory impl)
  content/get-content.ts  public read with fallback to src/content
  content/actions.ts      server actions: saveDraft, publish, rollback (each calls requireAdmin)
  repos/github.ts         owner check + stats fetch
  repos/store.ts          tracked_repos store
```

- `middleware.ts` matcher excludes `/admin`, `/api/auth`, `/api/contact` from locale redirects.
- `/admin/**` responses send `X-Robots-Tag: noindex, nofollow` and `Cache-Control: private, no-store`; `robots.txt` disallows `/admin`.
- The public bundle must not import anything from `@heroui/*` (enforced by a build check, §9).

## 4. Authentication and authorization

- **Library:** Auth.js v5 (`next-auth`), exact version pinned. Providers: Google, GitHub. JWT session strategy, no adapter, no user table.
- **Allowlist** from env, never from the database:
  - `ADMIN_GOOGLE_EMAIL` — matches `profile.email` only when `profile.email_verified === true`; comparison lowercased.
  - `ADMIN_GITHUB_ID` — matches the numeric `profile.id`. Username is ignored (usernames can be renamed and re-registered).
- `signIn` callback returns `false` for anyone not allowed, so no session is ever issued.
- **`requireAdmin()`** re-checks the session's provider + subject against the allowlist inside every server action and every admin route handler. The layout gate is UX, not the security boundary.
- Session max age 8 h. Cookie `__Secure-` prefixed, `HttpOnly`, `SameSite=Lax`.
- CSRF: Auth.js CSRF token for auth routes; Next server actions' built-in origin check for mutations.
- Missing auth env in production → admin returns 503 (fail closed), public site unaffected.

## 5. Content model

All schemas are zod, derived from today's `src/content` types. `Localized = { en: string; ja: string }`.

```ts
CustomField = {
  id: string;                       // nanoid, stable for reorder/diff
  label: Localized;                 // max 60 chars each
  kind: "text" | "link" | "list";
  value:
    | { kind: "text"; text: Localized }               // max 600 chars each
    | { kind: "link"; href: string; text: Localized } // href: https:// or mailto: only
    | { kind: "list"; items: Localized[] };           // max 20 items
};
```

- Every section object and every item (project, role, step, skill group, skill) gets `custom: CustomField[]` (max 12).
- Items get a stable `id`; projects keep `slug` (`^[a-z0-9-]{2,48}$`, unique).
- **Evidence rule (from memory `skills-must-be-evidence-backed`):** a skill saves only when `EVIDENCE` lists at least one project slug that exists or a LinkedIn source. Enforced in the schema with `superRefine`, so drafts with an unbacked skill cannot be published.
- Links: `SOCIALS` and `EMAIL` editable; URLs must be `https:`; email validated.
- Text is rendered as text only (React escaping). No HTML, no markdown, no `dangerouslySetInnerHTML`.
- Payload cap: whole draft ≤ 512 KB serialized.

### Collections

| Collection | Shape | Notes |
|---|---|---|
| `content_draft` | `{ _id: "draft", data, updatedAt, rev }` | Single doc. `rev` for optimistic concurrency (save fails if another tab saved first). |
| `content_versions` | `{ _id, data, publishedAt, by, note }` | Insert on publish; trim to newest 10. |
| `tracked_repos` | `{ _id: repoId, name, private, showName, order, addedAt }` | `repoId` is GitHub's numeric id. |
| `messages` | existing | Inbox reads/deletes. Adds a retention purge (delete older than N days, default 180). |

## 6. Public read path

- `getContent()` → latest `content_versions` doc, wrapped in `unstable_cache` with tag `content`.
- Fallback to the static `src/content` modules when `MONGODB_URI` is unset, the collection is empty, or the read throws (logged, not shown).
- Fallback data is validated by the same zod schema in a unit test, so the seed is always publishable.
- Publish and rollback call `revalidateTag("content")`.
- `projects/[slug]`: `dynamicParams` becomes `true`; unknown slug → `notFound()`. `generateStaticParams` still pre-renders the fallback slugs.
- New `Details` component renders `custom` fields under each item and section in the site's existing tokens (cream/charcoal/coral), respecting locale.
- **Seed:** first admin visit with an empty draft copies the fallback content into `content_draft`. No migration script.

## 7. Editor UI (HeroUI v3)

- Layout: left sidebar (sections, Repos, Inbox, Versions), main panel, sticky top bar with draft status, **Preview** and **Publish**.
- Per section: items as cards; add / remove (with confirm) / drag reorder (keyboard reorder too, React Aria).
- Each localized field shows EN and JA side by side on desktop, tabs on mobile; empty JA warns but does not block.
- Custom fields: "Add field" → pick kind → label + value. Reorder and remove.
- Validation errors show inline from the same zod schema used on the server.
- Publish opens a diff dialog (changed paths, before/after text) with an optional note.
- Versions page: list of 10 with time, note; Rollback copies a version into the draft and publishes it (asks to confirm).
- Dark mode default, theme matched to site tokens via HeroUI theme variables.
- Follow the design skills (`emil-design-eng`, `impeccable`) during the build.

## 8. Tracked repositories

- Add by name (`Developer2925/<name>` implied). Server calls `GET /repos/Developer2925/{name}` with `GITHUB_TOKEN` and accepts only when `owner.id === ADMIN_GITHUB_ID`. Stored by numeric repo id, so renames don't break tracking and a transferred repo is dropped on next refresh.
- `GITHUB_TOKEN`: fine-grained, resource owner `Developer2925`, read-only `Metadata` + `Contents` (for private repos). Server-only; never sent to the client.
- Stats per repo (cached daily, tag `repos`, also revalidated on change): commits in last 365 days via `/stats/commit_activity` (handle the `202 Accepted` warm-up by showing last cached value), last push, top 3 languages.
- Private repos are opt-in per repo; `showName: false` renders "Private repository" with stats only.
- The contribution calendar stays as it is; tracked repos appear as a row of cards under it.
- GitHub errors or rate limit → cards show last cached stats; the section never throws.

## 9. Security

- Threats in scope: unauthorized write, session theft, CSRF on server actions, stored XSS via content, SSRF/abuse through the repo lookup, token leakage, data loss on publish.
- Controls: allowlist in env + `requireAdmin()` on every mutation; zod strict on every input; text-only rendering; repo lookup only to `api.github.com` with a name matching `^[A-Za-z0-9._-]{1,100}$`; token server-only; versions kept for rollback; optimistic concurrency on draft.
- CSP update: allow `accounts.google.com` / `github.com` only as form/navigation targets for sign-in; admin keeps the existing headers plus `no-store`.
- Build check: a test fails if any file under `src/app/[locale]` or `src/components` imports `@heroui/`.
- Full `security-audit` (full mode) on the phase diff before push; findings fixed test-first and logged in `docs/decisions.md`.

## 10. Environment (new)

| Var | Purpose |
|---|---|
| `AUTH_SECRET` | Auth.js JWT signing (32+ random bytes) |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Google OAuth client (redirect `/api/auth/callback/google`) |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | GitHub OAuth app (redirect `/api/auth/callback/github`) |
| `ADMIN_GOOGLE_EMAIL` | `omdhakulkar2925@gmail.com` |
| `ADMIN_GITHUB_ID` | numeric id of `Developer2925` |
| `GITHUB_TOKEN` | fine-grained, read-only, owner `Developer2925` |

All added to `.env.example` with names only. Owner creates the OAuth apps and token; values never printed or committed.

## 11. Testing

- Unit: every schema (valid seed, each limit, bad URL schemes, evidence rule); `isAllowed` (verified/unverified email, case, matching username with wrong id, other provider); publish/rollback/trim-to-10; optimistic `rev` conflict; repo owner check with mocked GitHub (other owner, transferred, 404, 202 warm-up, rate limit); `getContent` fallback paths; no `@heroui` import in public tree.
- Integration (gated by `MONGODB_TEST_URI`, throwaway db, dropped after): draft → publish → rollback round trip.
- Manual: sign-in with both providers, denial for another account, publish visible on `/en` and `/ja`, Lighthouse public scores unchanged (mobile perf ≥ 90, others 100).

## 12. Out of scope

Image upload, multiple admins/roles, other GitHub accounts or orgs, scheduled publishing, analytics, markdown/rich text, editing the avatar or pet assets.
