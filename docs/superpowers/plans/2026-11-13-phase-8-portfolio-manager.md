# Phase 8 — Portfolio Manager Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Owner rule: agents only with explicit permission; default is inline execution.

**Goal:** A private `/admin` manager (Google + GitHub sign-in, allowlisted) that edits every piece of portfolio content with custom fields, publishes drafts to MongoDB without a redeploy, reads contact messages, and tracks `Developer2925` repositories on the Activity dashboard.

**Architecture:** One zod schema (`SiteContent`) describes all editable content. The public page reads the latest published version through `getContent()` (cached, tag `content`) and falls back to a seed built from today's `src/content` modules and dictionaries. `/admin` is a separate root layout with HeroUI v3; every server action re-checks an env allowlist via `requireAdmin()`.

**Tech Stack:** Next 15.5.29 App Router, React 19, Tailwind v4, zod 4, mongodb 7, `next-auth@5.0.0-beta.32` (pinned exact), `@heroui/react@3.2.7` + `@heroui/styles@3.2.7` (pinned exact), Vitest 5.

**Spec:** `docs/superpowers/specs/2026-11-13-portfolio-manager-design.md`

**Deviations from the spec (deliberate, smaller):**
- One client editor at `/admin` with an in-memory section switcher instead of a route per section, so unsaved edits survive switching sections.
- Reorder with up/down buttons (keyboard-accessible), not drag-and-drop.
- Preview uses Next `draftMode()` on the real public routes (`/admin/preview?locale=en`) instead of `/admin/preview/[locale]`, so preview renders with the public layout and styles.
- Message retention: manual "Delete older than N days" (default 180), no scheduled job.
- Tracked repos sort by `addedAt`; no `order` field.
- Project custom fields render on the case-study page, not on carousel cards (fixed card design). Project section-level custom fields render under the carousel.
- `CustomField` keeps `kind` only inside `value` (one discriminator, not two).

**Run commands:** `npm test` (Vitest), `npx tsc --noEmit`, `npm run lint`, `npm run build` (stop `next dev` first, then `rm -rf .next`).

---

## File map

| File | Responsibility |
|---|---|
| `src/lib/mongo.ts` (new) | One cached `Db` connection for contact, content, inbox, repos |
| `src/lib/contact-runtime.ts` (mod) | Uses `getDb()` |
| `src/content/icon-keys.ts` (new) | `ICON_KEYS` tuple (client-safe) |
| `src/content/icons.ts` (new) | `ICONS: Record<IconKey, SvgIcon>` (server only, SVG strings) |
| `src/content/hero-tools.ts` (new) | Hero chip defaults moved out of `hero.tsx` |
| `src/content/skills.ts` (mod) | Raw defs with icon keys + `EVIDENCE`; no computed masks |
| `src/content/seed.ts` (new) | `seed: SiteContent` from static modules + dictionaries |
| `src/lib/content/schema.ts` (new) | zod `draftContent`, `publishableContent`, `CustomField`, `unbackedSkills` |
| `src/lib/content/resolve.ts` (new) | Localize content into component view models, masks, details |
| `src/lib/content/store.ts` (new) | `ContentStore` interface + memory impl |
| `src/lib/content/store-mongo.ts` (new) | Mongo impl |
| `src/lib/content/runtime.ts` (new) | `getContentStore()` |
| `src/lib/content/get-content.ts` (new) | Public read: draft (preview) → published → seed |
| `src/lib/content/diff.ts` (new) | `diffPaths(a, b)` for the publish dialog |
| `src/components/details.tsx` (new) | Renders resolved custom fields |
| `src/lib/admin/allow.ts` (new) | `isAllowed`, `identityFromProfile`, `adminConfigured` |
| `src/auth.ts` (new) | Auth.js config |
| `src/lib/admin/require-admin.ts` (new) | `requireAdmin`, `isAdmin` |
| `src/app/api/auth/[...nextauth]/route.ts` (new) | Auth handlers |
| `src/lib/inbox.ts` (new) | List / mark read / delete / purge messages |
| `src/lib/repos/github.ts` (new) | `lookupRepo`, `repoStats` |
| `src/lib/repos/store.ts` (new) | Tracked repo store (memory + Mongo) |
| `src/lib/repos/get-tracked.ts` (new) | Public cached stats |
| `src/components/sections/tracked-repos.tsx` (new) | Repo cards under Activity |
| `src/app/admin/**` (new) | Root layout, login, editor, repos, inbox, versions, preview, actions |
| `src/app/robots.ts` (new) | Disallow `/admin`, `/api` |
| `src/middleware.ts`, `next.config.ts` (mod) | Skip `/admin`; admin headers |
| `src/app/[locale]/page.tsx`, `projects/[slug]/page.tsx`, hero/about/projects/skills/experience/education/contact components (mod) | Read content via props, render `Details` |

---

## Milestone 1 — Content model (no visible change)

### Task 1: Shared Mongo connection

**Files:** Create `src/lib/mongo.ts`. Modify `src/lib/contact-runtime.ts`.

- [ ] **Step 1: Write `src/lib/mongo.ts`**

```ts
import { MongoClient, type Db } from "mongodb";

const g = globalThis as { __mongoDb?: Promise<Db> };

/** One cached connection per process. null when MONGODB_URI is unset. A failed connect is retried on the next call. */
export function getDb(): Promise<Db> | null {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;
  g.__mongoDb ??= (async () => {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 4000, maxPoolSize: 5, appName: "portfolio" });
    await client.connect();
    return client.db(process.env.MONGODB_DB || "portfolio");
  })().catch((e) => {
    g.__mongoDb = undefined;
    throw e;
  });
  return g.__mongoDb;
}
```

- [ ] **Step 2: Replace the body of `getStore()` in `src/lib/contact-runtime.ts`**

```ts
import type { ContactStore } from "./contact";
import { createMongoStore } from "./contact-mongo";
import { createMemoryStore } from "./contact-store";
import { getDb } from "./mongo";

const g = globalThis as { __contactStore?: Promise<ContactStore>; __contactMemory?: ContactStore };

/** Mongo when MONGODB_URI is set; in-memory under `next dev`; otherwise null (route answers 503). */
export async function getStore(): Promise<ContactStore | null> {
  const db = getDb();
  if (db) {
    g.__contactStore ??= (async () => {
      const store = createMongoStore(await db);
      await store.ensureIndexes();
      return store;
    })().catch((e) => {
      g.__contactStore = undefined;
      throw e;
    });
    return g.__contactStore;
  }
  if (process.env.NODE_ENV === "development") {
    g.__contactMemory ??= createMemoryStore();
    return g.__contactMemory;
  }
  return null;
}
```

Keep `hashSecret` unchanged.

- [ ] **Step 3: Run** `npm test && npx tsc --noEmit` → all pass (111 pass, 5 skipped).
- [ ] **Step 4: Commit** `refactor: share one MongoDB connection`

### Task 2: Icon registry

**Files:** Create `src/content/icon-keys.ts`, `src/content/icons.ts`, `src/content/icons.test.ts`.

- [ ] **Step 1: Write the failing test `src/content/icons.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { ICON_KEYS } from "./icon-keys";
import { ICONS } from "./icons";

describe("icon registry", () => {
  it("every key has an svg", () => {
    for (const k of ICON_KEYS) expect(typeof ICONS[k].svg, k).toBe("string");
  });
  it("keys are unique", () => expect(new Set(ICON_KEYS).size).toBe(ICON_KEYS.length));
});
```

- [ ] **Step 2: Run** `npx vitest run src/content/icons.test.ts` → FAIL (module not found).
- [ ] **Step 3: Write `src/content/icon-keys.ts`**

```ts
/** Icons the manager can pick. Client-safe (no SVG data). Add a key here and in icons.ts together. */
export const ICON_KEYS = [
  "axios", "claude", "claude-code", "cloudinary", "docker", "expo", "express", "fastify", "figma", "github",
  "google-cloud", "heroui", "instagram", "javascript", "linkedin", "maplibre", "mcp", "mongodb", "motion",
  "mysql", "node", "postman", "react", "redis", "socketio", "tailwind", "typescript", "vite", "zod",
] as const;

export type IconKey = (typeof ICON_KEYS)[number];
```

- [ ] **Step 4: Write `src/content/icons.ts`**

```ts
import axios from "thesvg/axios";
import claude from "thesvg/claude";
import claudeCode from "thesvg/claude-code";
import cloudinary from "thesvg/cloudinary";
import docker from "thesvg/docker";
import expo from "thesvg/expo";
import express from "thesvg/expressdotjs";
import fastify from "thesvg/fastify";
import figma from "thesvg/figma";
import github from "thesvg/github";
import googleCloud from "thesvg/googlecloud";
import heroui from "thesvg/heroui";
import instagram from "thesvg/instagram";
import javascript from "thesvg/javascript";
import linkedin from "thesvg/linkedin";
import maplibre from "thesvg/maplibre";
import mcp from "thesvg/model-context-protocol";
import mongodb from "thesvg/mongodb";
import motion from "thesvg/motion";
import mysql from "thesvg/mysql";
import node from "thesvg/nodedotjs";
import postman from "thesvg/postman";
import react from "thesvg/react";
import redis from "thesvg/redis";
import socketio from "thesvg/socketdotio";
import tailwind from "thesvg/tailwindcss";
import typescript from "thesvg/typescript";
import vite from "thesvg/vite";
import zod from "thesvg/zod";
import type { iconMask } from "@/lib/icon-mask";
import type { IconKey } from "./icon-keys";

type SvgIcon = Parameters<typeof iconMask>[0];

/** Server-only: SVG strings. Record type forces one entry per key. */
export const ICONS: Record<IconKey, SvgIcon> = {
  axios, claude, "claude-code": claudeCode, cloudinary, docker, expo, express, fastify, figma, github,
  "google-cloud": googleCloud, heroui, instagram, javascript, linkedin, maplibre, mcp, mongodb, motion,
  mysql, node, postman, react, redis, socketio, tailwind, typescript, vite, zod,
};
```

- [ ] **Step 5: Run** the test → PASS. **Commit** `feat(content): icon registry`

### Task 3: Content schema

**Files:** Create `src/lib/content/schema.ts`, `src/lib/content/schema.test.ts`.

- [ ] **Step 1: Write the failing test `src/lib/content/schema.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { seed } from "@/content/seed";
import { draftContent, publishableContent, unbackedSkills } from "./schema";

const clone = () => structuredClone(seed);

describe("content schema", () => {
  it("seed is publishable", () => {
    const r = publishableContent.safeParse(seed);
    expect(r.success, JSON.stringify(r.error?.issues.slice(0, 3))).toBe(true);
  });
  it("rejects unknown keys", () => {
    expect(draftContent.safeParse({ ...clone(), extra: 1 }).success).toBe(false);
  });
  it("rejects javascript: and http: links in custom fields", () => {
    for (const href of ["javascript:alert(1)", "http://example.com", "data:text/html,x"]) {
      const c = clone();
      c.about.custom = [{ id: "field-001", label: { en: "x", ja: "" }, value: { kind: "link", href, text: { en: "x", ja: "" } } }];
      expect(draftContent.safeParse(c).success, href).toBe(false);
    }
  });
  it("accepts https and mailto links", () => {
    for (const href of ["https://example.com/a", "mailto:a@b.co"]) {
      const c = clone();
      c.about.custom = [{ id: "field-001", label: { en: "x", ja: "" }, value: { kind: "link", href, text: { en: "x", ja: "" } } }];
      expect(draftContent.safeParse(c).success, href).toBe(true);
    }
  });
  it("caps custom fields at 12 and labels at 60 chars", () => {
    const c = clone();
    const f = (i: number) => ({ id: `field-${100 + i}`, label: { en: "x", ja: "" }, value: { kind: "text" as const, text: { en: "y", ja: "" } } });
    c.about.custom = Array.from({ length: 13 }, (_, i) => f(i));
    expect(draftContent.safeParse(c).success).toBe(false);
    c.about.custom = [{ ...f(0), label: { en: "x".repeat(61), ja: "" } }];
    expect(draftContent.safeParse(c).success).toBe(false);
  });
  it("social links must be https", () => {
    const c = clone();
    c.contact.socials[0].href = "http://github.com/x";
    expect(draftContent.safeParse(c).success).toBe(false);
  });
  it("empty JA is allowed, empty EN is not", () => {
    const c = clone();
    c.hero.role = { en: "Role", ja: "" };
    expect(draftContent.safeParse(c).success).toBe(true);
    c.hero.role = { en: "", ja: "役割" };
    expect(draftContent.safeParse(c).success).toBe(false);
  });
  it("duplicate project slugs block publish but not draft", () => {
    const c = clone();
    c.projects.items[1].slug = c.projects.items[0].slug;
    expect(draftContent.safeParse(c).success).toBe(true);
    expect(publishableContent.safeParse(c).success).toBe(false);
  });
  it("an unbacked skill blocks publish", () => {
    const c = clone();
    c.skills.groups[0].skills.push({ id: "skill-999", label: "Python", icon: null, level: 50, match: ["Python"], custom: [] });
    expect(unbackedSkills(c)).toEqual(["Python"]);
    expect(publishableContent.safeParse(c).success).toBe(false);
  });
  it("evidence entry backs a skill", () => {
    const c = clone();
    c.skills.groups[0].skills.push({ id: "skill-999", label: "Python", icon: null, level: 50, match: ["Python"], custom: [] });
    c.skills.evidence.push({ name: "Python", source: "test" });
    expect(unbackedSkills(c)).toEqual([]);
  });
});
```

- [ ] **Step 2: Run** → FAIL (modules missing; seed comes in Task 4 — run this test after Task 4).
- [ ] **Step 3: Write `src/lib/content/schema.ts`**

```ts
import { z } from "zod";
import { ICON_KEYS } from "@/content/icon-keys";

const text = (max: number) => z.string().trim().max(max);
/** EN required, JA optional (falls back to EN on the site). */
export const localized = (max: number) => z.strictObject({ en: text(max).min(1), ja: text(max) });
const id = z.string().regex(/^[A-Za-z0-9_-]{6,32}$/);

const hasScheme = (schemes: string[]) => (u: string) => {
  try {
    return schemes.includes(new URL(u).protocol);
  } catch {
    return false;
  }
};
const httpsUrl = z.string().max(300).refine(hasScheme(["https:"]), "https:// link required");
const linkHref = z.string().max(300).refine(hasScheme(["https:", "mailto:"]), "https:// or mailto: link required");
const iconKey = z.enum(ICON_KEYS);

export const customValue = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("text"), text: localized(600) }),
  z.strictObject({ kind: z.literal("link"), href: linkHref, text: localized(120) }),
  z.strictObject({ kind: z.literal("list"), items: z.array(localized(200)).max(20) }),
]);
export const customField = z.strictObject({ id, label: localized(60), value: customValue });
const custom = z.array(customField).max(12);

const project = z.strictObject({
  slug: z.string().regex(/^[a-z0-9-]{2,48}$/),
  title: text(80).min(1),
  lines: z.tuple([text(24).min(1), text(24).min(1)]),
  kind: z.enum(["professional", "personal"]),
  year: z.string().regex(/^\d{4}$/),
  summary: localized(200),
  description: localized(2000),
  stack: z.array(text(40).min(1)).max(20),
  custom,
});
const skill = z.strictObject({
  id,
  label: text(40).min(1),
  icon: iconKey.nullable(),
  level: z.number().int().min(0).max(100),
  match: z.array(text(40).min(1)).min(1).max(10),
  custom,
});
const role = z.strictObject({
  id,
  company: localized(120),
  title: localized(120),
  period: localized(60),
  place: localized(80),
  points: z.array(localized(400)).max(10),
  custom,
});
const step = z.strictObject({ id, school: localized(160), degree: localized(160), period: text(40).min(1), note: localized(400), custom });

export const draftContent = z.strictObject({
  hero: z.strictObject({
    eyebrow: localized(120),
    greeting: localized(80),
    role: localized(300),
    tools: z.array(z.strictObject({ id, label: text(40).min(1), icon: iconKey })).max(12),
    custom,
  }),
  about: z.strictObject({
    lead: localized(200),
    body: localized(1200),
    based: localized(80),
    languages: localized(160),
    degree: localized(160),
    focus: localized(160),
    custom,
  }),
  projects: z.strictObject({ items: z.array(project).max(30), custom }),
  skills: z.strictObject({
    groups: z.array(z.strictObject({ id, title: localized(60), skills: z.array(skill).max(30), custom })).max(8),
    evidence: z.array(z.strictObject({ name: text(60).min(1), source: text(160).min(1) })).max(40),
    custom,
  }),
  experience: z.strictObject({ items: z.array(role).max(20), custom }),
  education: z.strictObject({ items: z.array(step).max(20), custom }),
  contact: z.strictObject({
    email: z.email().max(120),
    socials: z.array(z.strictObject({ id, label: text(30).min(1), handle: text(60).min(1), href: httpsUrl, icon: iconKey.nullable() })).max(8),
    custom,
  }),
});

export type SiteContent = z.output<typeof draftContent>;
export type CustomField = z.output<typeof customField>;
export type Localized = { en: string; ja: string };

/** Skills with no project stack match and no evidence entry (owner rule: no invented skills). */
export function unbackedSkills(c: SiteContent): string[] {
  const tech = new Set(c.projects.items.flatMap((p) => p.stack));
  const evidence = new Set(c.skills.evidence.map((e) => e.name));
  return c.skills.groups
    .flatMap((g) => g.skills)
    .filter((s) => !evidence.has(s.label) && !s.match.some((m) => tech.has(m) || evidence.has(m)))
    .map((s) => s.label);
}

const dupes = (xs: string[]) => xs.filter((x, i) => xs.indexOf(x) !== i);

function allIds(c: SiteContent): string[] {
  const customIds = (f: CustomField[]) => f.map((x) => x.id);
  return [
    ...c.hero.tools.map((t) => t.id),
    ...c.skills.groups.flatMap((g) => [g.id, ...g.skills.map((s) => s.id), ...g.skills.flatMap((s) => customIds(s.custom)), ...customIds(g.custom)]),
    ...c.experience.items.flatMap((r) => [r.id, ...customIds(r.custom)]),
    ...c.education.items.flatMap((s) => [s.id, ...customIds(s.custom)]),
    ...c.projects.items.flatMap((p) => customIds(p.custom)),
    ...c.contact.socials.map((s) => s.id),
    ...[c.hero, c.about, c.projects, c.skills, c.experience, c.education, c.contact].flatMap((s) => customIds(s.custom)),
  ];
}

/** Stricter checks that only gate Publish, so a half-finished draft can still be saved. */
export const publishableContent = draftContent.superRefine((c, ctx) => {
  for (const s of dupes(c.projects.items.map((p) => p.slug))) ctx.addIssue({ code: "custom", path: ["projects"], message: `Duplicate slug: ${s}` });
  for (const i of dupes(allIds(c))) ctx.addIssue({ code: "custom", path: [], message: `Duplicate id: ${i}` });
  for (const s of unbackedSkills(c))
    ctx.addIssue({ code: "custom", path: ["skills"], message: `Skill "${s}" has no project or evidence entry` });
});
```

- [ ] **Step 4:** Continue to Task 4 (seed), then run `npx vitest run src/lib/content/schema.test.ts` → PASS.

### Task 4: Seed from today's content

**Files:** Create `src/content/hero-tools.ts`, `src/content/seed.ts`. Modify `src/content/skills.ts`, `src/content/content.test.ts`.

- [ ] **Step 1: Write `src/content/hero-tools.ts`**

```ts
import type { IconKey } from "./icon-keys";

// the toolkit around Claude — only tools backed by projects or LinkedIn (see skills.ts EVIDENCE)
export const HERO_TOOLS: [label: string, icon: IconKey][] = [
  ["Claude Code", "claude-code"],
  ["MCP", "mcp"],
  ["Figma", "figma"],
  ["GitHub", "github"],
  ["React", "react"],
  ["TypeScript", "typescript"],
  ["Node.js", "node"],
  ["Express", "express"],
  ["MySQL", "mysql"],
];
```

- [ ] **Step 2: Rewrite `src/content/skills.ts` to raw data** (masks and counts move to `resolve.ts`)

```ts
import type { IconKey } from "./icon-keys";
import type { Localized } from "./types";

/** level: self-assessed 0–100. match: project stack names that count as this skill (default [label]). */
export type SkillDef = [label: string, icon: IconKey | null, level: number, match?: string[]];
export type SkillGroupDef = { title: Localized; skills: SkillDef[] };

/** Technologies in stacks that are practices, not skills (excluded from the coverage test). */
export const NOT_TECH = new Set(["Design system", "Static analysis", "Load-tested"]);

/** Evidence outside project stacks. A skill is listed only if a match is in a stack or here. */
export const EVIDENCE: Record<string, string> = {
  JavaScript: "LinkedIn headline",
  "Google Cloud": "LinkedIn skills (GCP)",
  Postman: "LinkedIn skills",
  "Claude & Claude Code": "Anthropic courses on LinkedIn; daily tooling",
  "Git & GitHub": "github.com/Developer2925, it-initiative-lang",
  Figma: "designs the さくら会 enterprise UI in Figma",
};

export const SKILL_GROUPS: SkillGroupDef[] = [
  { title: { en: "AI & Claude", ja: "AI・Claude" }, skills: [["Claude & Claude Code", "claude", 85], ["MCP", "mcp", 85, ["MCP", "MCP SDK"]]] },
  {
    title: { en: "Frontend", ja: "フロントエンド" },
    skills: [
      ["React", "react", 85], ["TypeScript", "typescript", 80], ["JavaScript", "javascript", 85], ["Tailwind CSS", "tailwind", 85],
      ["Framer Motion", "motion", 70], ["HeroUI", "heroui", 75], ["Expo / React Native", "expo", 55, ["Expo"]], ["Vite", "vite", 75],
      ["MapLibre GL", "maplibre", 55],
    ],
  },
  {
    title: { en: "Backend & data", ja: "バックエンド・データ" },
    skills: [
      ["Node.js", "node", 80], ["Express", "express", 80], ["Fastify", "fastify", 60], ["Socket.io", "socketio", 55],
      ["MySQL", "mysql", 75], ["MongoDB", "mongodb", 70], ["Redis", "redis", 50], ["Zod", "zod", 70],
    ],
  },
  {
    title: { en: "Cloud & tools", ja: "クラウド・ツール" },
    skills: [
      ["Google Cloud / Cloud Run", "google-cloud", 60, ["Cloud Run", "Google Cloud"]], ["Docker", "docker", 55], ["Git & GitHub", "github", 80],
      ["Postman", "postman", 70], ["Axios", "axios", 75], ["Cloudinary", "cloudinary", 55], ["Univer Sheets", null, 50], ["Figma", "figma", 55],
    ],
  },
];
```

Before writing: copy the exact level numbers and match arrays from the current file (above values are today's). `skillGroups`, `projectTech`, `isCovered` are removed; their test moves to the seed (Step 5).

- [ ] **Step 3: Write `src/content/seed.ts`**

```ts
import en from "@/i18n/dictionaries/en";
import ja from "@/i18n/dictionaries/ja";
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { SiteContent } from "@/lib/content/schema";
import { education } from "./education";
import { experience } from "./experience";
import { HERO_TOOLS } from "./hero-tools";
import { EMAIL, SOCIALS } from "./links";
import { projects } from "./projects";
import { EVIDENCE, SKILL_GROUPS } from "./skills";

const L = (pick: (d: Dictionary) => string) => ({ en: pick(en), ja: pick(ja) });
const sid = (prefix: string, i: number) => `${prefix}-${String(i).padStart(3, "0")}`;

/** Fallback and first draft: today's static content in the manager's shape. */
export const seed: SiteContent = {
  hero: {
    eyebrow: L((d) => d.hero.eyebrow),
    greeting: L((d) => d.hero.greeting),
    role: L((d) => d.hero.role),
    tools: HERO_TOOLS.map(([label, icon], i) => ({ id: sid("tool", i), label, icon })),
    custom: [],
  },
  about: {
    lead: L((d) => d.about.lead),
    body: L((d) => d.about.body),
    based: L((d) => d.about.based),
    languages: L((d) => d.about.languages),
    degree: L((d) => d.about.degree),
    focus: L((d) => d.about.focus),
    custom: [],
  },
  projects: { items: projects.map((p) => ({ ...p, lines: [...p.lines], stack: [...p.stack], custom: [] })), custom: [] },
  skills: {
    groups: SKILL_GROUPS.map((g, gi) => ({
      id: sid("group", gi),
      title: g.title,
      skills: g.skills.map(([label, icon, level, match = [label]], si) => ({ id: sid(`skill-${gi}`, si), label, icon, level, match, custom: [] })),
      custom: [],
    })),
    evidence: Object.entries(EVIDENCE).map(([name, source]) => ({ name, source })),
    custom: [],
  },
  experience: { items: experience.map((r, i) => ({ id: sid("role", i), ...r, custom: [] })), custom: [] },
  education: { items: education.map((s, i) => ({ id: sid("step", i), ...s, custom: [] })), custom: [] },
  contact: { email: EMAIL, socials: SOCIALS.map((s) => ({ id: sid(`social-${s.id}`, 0), label: s.label, handle: s.handle, href: s.href, icon: s.id })), custom: [] },
};
```

- [ ] **Step 4: Replace the `skills` and `no unbacked skills` blocks in `src/content/content.test.ts`**

```ts
describe("skills", () => {
  it("every technology used in a project is listed as a skill", async () => {
    const { seed } = await import("./seed");
    const { NOT_TECH } = await import("./skills");
    const listed = new Set(seed.skills.groups.flatMap((g) => g.skills.flatMap((s) => s.match)));
    const tech = [...new Set(seed.projects.items.flatMap((p) => p.stack))].filter((t) => !NOT_TECH.has(t));
    expect(tech.filter((t) => !listed.has(t))).toEqual([]);
  });
  it("no unbacked skills in the seed", async () => {
    const { seed } = await import("./seed");
    const { unbackedSkills } = await import("@/lib/content/schema");
    expect(unbackedSkills(seed)).toEqual([]);
  });
});
```

- [ ] **Step 5: Run** `npx vitest run src/content src/lib/content/schema.test.ts` → PASS. `npx tsc --noEmit` fails only in `page.tsx` (uses removed `skillGroups`) — fixed in Task 8.
- [ ] **Step 6: Commit** `feat(content): zod schema and seed from static content`

### Task 5: Resolve content into view models

**Files:** Create `src/lib/content/resolve.ts`, `src/lib/content/resolve.test.ts`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import { seed } from "@/content/seed";
import { pick, resolveFields, resolveSkills } from "./resolve";

describe("resolve", () => {
  it("pick falls back to EN when JA is empty", () => {
    expect(pick({ en: "Hi", ja: "" }, "ja")).toBe("Hi");
    expect(pick({ en: "Hi", ja: "やあ" }, "ja")).toBe("やあ");
  });
  it("resolves each custom field kind", () => {
    const out = resolveFields(
      [
        { id: "a-0001", label: { en: "Note", ja: "メモ" }, value: { kind: "text", text: { en: "t", ja: "" } } },
        { id: "a-0002", label: { en: "Repo", ja: "" }, value: { kind: "link", href: "https://x.dev", text: { en: "", ja: "" } } },
        { id: "a-0003", label: { en: "Tags", ja: "" }, value: { kind: "list", items: [{ en: "A", ja: "エー" }] } },
      ] as never,
      "ja",
    );
    expect(out).toEqual([
      { id: "a-0001", label: "メモ", kind: "text", text: "t" },
      { id: "a-0002", label: "Repo", kind: "link", href: "https://x.dev", text: "https://x.dev" },
      { id: "a-0003", label: "Tags", kind: "list", items: ["エー"] },
    ]);
  });
  it("counts projects per skill and builds masks", () => {
    const groups = resolveSkills(seed, "en");
    const react = groups.flatMap((g) => g.skills).find((s) => s.label === "React")!;
    expect(react.projects).toBeGreaterThan(0);
    expect(react.mask).toMatch(/^url\("data:image\/svg\+xml,/);
  });
});
```

Note: `{ en: "", ja: "" }` is not valid content (EN required) but the resolver must still be safe; the `as never` cast is intentional.

- [ ] **Step 2: Run** → FAIL. **Step 3: Write `src/lib/content/resolve.ts`**

```ts
import { ICONS } from "@/content/icons";
import type { IconKey } from "@/content/icon-keys";
import type { Locale } from "@/i18n/config";
import { iconMask } from "@/lib/icon-mask";
import type { CustomField, Localized, SiteContent } from "./schema";

export type ResolvedField =
  | { id: string; label: string; kind: "text"; text: string }
  | { id: string; label: string; kind: "link"; href: string; text: string }
  | { id: string; label: string; kind: "list"; items: string[] };

export const pick = (l: Localized, locale: Locale) => l[locale] || l.en;
export const maskFor = (key: IconKey | null) => (key ? iconMask(ICONS[key]) : null);

export function resolveFields(fields: CustomField[], locale: Locale): ResolvedField[] {
  return fields.map((f): ResolvedField => {
    const label = pick(f.label, locale);
    const v = f.value;
    if (v.kind === "text") return { id: f.id, label, kind: "text", text: pick(v.text, locale) };
    if (v.kind === "link") return { id: f.id, label, kind: "link", href: v.href, text: pick(v.text, locale) || v.href };
    return { id: f.id, label, kind: "list", items: v.items.map((i) => pick(i, locale)).filter(Boolean) };
  });
}

export function resolveSkills(c: SiteContent, locale: Locale) {
  const stacks = c.projects.items.map((p) => p.stack);
  return c.skills.groups.map((g) => ({
    title: pick(g.title, locale),
    details: resolveFields(g.custom, locale),
    skills: g.skills.map((s) => ({
      label: s.label,
      mask: maskFor(s.icon),
      level: s.level,
      projects: stacks.filter((st) => st.some((x) => s.match.includes(x))).length,
      details: resolveFields(s.custom, locale),
    })),
  }));
}

export const resolveRoles = (c: SiteContent, locale: Locale) =>
  c.experience.items.map((r) => ({
    company: pick(r.company, locale),
    title: pick(r.title, locale),
    period: pick(r.period, locale),
    place: pick(r.place, locale),
    points: r.points.map((p) => pick(p, locale)),
    details: resolveFields(r.custom, locale),
  }));

export const resolveSteps = (c: SiteContent, locale: Locale) =>
  c.education.items.map((s) => ({
    school: pick(s.school, locale),
    degree: pick(s.degree, locale),
    period: s.period,
    note: pick(s.note, locale),
    details: resolveFields(s.custom, locale),
  }));

export const resolveChips = (c: SiteContent) => c.hero.tools.map((t) => ({ label: t.label, mask: iconMask(ICONS[t.icon]) }));

export const resolveSocials = (c: SiteContent) =>
  c.contact.socials.map((s) => ({ id: s.id, label: s.label, handle: s.handle, href: s.href, mask: maskFor(s.icon) }));
```

- [ ] **Step 4: Run** → PASS. **Commit** `feat(content): resolvers for localized view models`

### Task 6: Content store (memory + Mongo)

**Files:** Create `src/lib/content/store.ts`, `src/lib/content/store-mongo.ts`, `src/lib/content/store.test.ts`.

- [ ] **Step 1: Write the failing test** (shared contract; Mongo leg gated like the contact tests)

```ts
import { MongoClient } from "mongodb";
import { afterAll, describe, expect, it } from "vitest";
import { seed } from "@/content/seed";
import { KEEP_VERSIONS, createMemoryContentStore, type ContentStore } from "./store";
import { createMongoContentStore } from "./store-mongo";

const uri = process.env.MONGODB_TEST_URI;
let client: MongoClient | undefined;
const dbName = `content_test_${Date.now()}`;
afterAll(async () => {
  if (client) {
    await client.db(dbName).dropDatabase();
    await client.close();
  }
});

const factories: [string, () => Promise<ContentStore>][] = [["memory", async () => createMemoryContentStore()]];
if (uri)
  factories.push([
    "mongo",
    async () => {
      client ??= await new MongoClient(uri).connect();
      // fresh collections per test via a random prefix
      return createMongoContentStore(client.db(dbName), `run${Math.random().toString(36).slice(2, 8)}_`);
    },
  ]);

describe.each(factories)("content store (%s)", (_, make) => {
  it("creates a draft at rev 0 and rejects a stale rev", async () => {
    const s = await make();
    expect(await s.getDraft()).toBeNull();
    const a = await s.saveDraft(seed, 0);
    expect(a).toEqual({ ok: true, rev: 1 });
    expect(await s.saveDraft(seed, 0)).toEqual({ ok: false });
    expect(await s.saveDraft(seed, 1)).toEqual({ ok: true, rev: 2 });
    expect((await s.getDraft())?.rev).toBe(2);
  });
  it("publishes the draft and keeps the newest versions only", async () => {
    const s = await make();
    await s.saveDraft(seed, 0);
    expect(await s.latest()).toBeNull();
    for (let i = 0; i < KEEP_VERSIONS + 2; i++) await s.publish("github", `v${i}`, new Date(2026, 0, 1, 0, i));
    const list = await s.versions();
    expect(list).toHaveLength(KEEP_VERSIONS);
    expect(list[0].note).toBe(`v${KEEP_VERSIONS + 1}`);
    expect(await s.latest()).toEqual(seed);
    expect(await s.version(list[0].id)).toEqual(seed);
    expect(await s.version("missing")).toBeNull();
  });
  it("publish without a draft throws", async () => {
    await expect((await make()).publish("github", "", new Date())).rejects.toThrow();
  });
});
```

- [ ] **Step 2: Run** → FAIL. **Step 3: Write `src/lib/content/store.ts`**

```ts
import { randomUUID } from "node:crypto";
import type { SiteContent } from "./schema";

export const KEEP_VERSIONS = 10;
export type VersionMeta = { id: string; publishedAt: Date; by: string; note: string };
export type SaveResult = { ok: true; rev: number } | { ok: false };

export interface ContentStore {
  getDraft(): Promise<{ data: SiteContent; rev: number } | null>;
  /** rev 0 creates the draft; otherwise succeeds only when rev matches (optimistic concurrency). */
  saveDraft(data: SiteContent, rev: number): Promise<SaveResult>;
  /** Copies the draft into a new version and trims history to KEEP_VERSIONS. Throws without a draft. */
  publish(by: string, note: string, now?: Date): Promise<VersionMeta>;
  latest(): Promise<SiteContent | null>;
  versions(): Promise<VersionMeta[]>;
  version(id: string): Promise<SiteContent | null>;
}

/** Dev and tests. Deep-copies on the way in and out so callers can't mutate stored state. */
export function createMemoryContentStore(): ContentStore {
  let draft: { data: SiteContent; rev: number } | null = null;
  let versions: (VersionMeta & { data: SiteContent })[] = [];
  const copy = <T,>(x: T) => structuredClone(x);
  return {
    async getDraft() {
      return draft && copy(draft);
    },
    async saveDraft(data, rev) {
      if ((draft?.rev ?? 0) !== rev) return { ok: false };
      draft = { data: copy(data), rev: rev + 1 };
      return { ok: true, rev: draft.rev };
    },
    async publish(by, note, now = new Date()) {
      if (!draft) throw new Error("no draft to publish");
      const v = { id: randomUUID(), publishedAt: now, by, note, data: copy(draft.data) };
      versions = [v, ...versions].sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime()).slice(0, KEEP_VERSIONS);
      const { data: _, ...meta } = v;
      return meta;
    },
    async latest() {
      return versions[0] ? copy(versions[0].data) : null;
    },
    async versions() {
      return versions.map(({ data: _, ...m }) => m);
    },
    async version(id) {
      const v = versions.find((x) => x.id === id);
      return v ? copy(v.data) : null;
    },
  };
}
```

- [ ] **Step 4: Write `src/lib/content/store-mongo.ts`**

```ts
import { randomUUID } from "node:crypto";
import type { Db } from "mongodb";
import type { SiteContent } from "./schema";
import { KEEP_VERSIONS, type ContentStore } from "./store";

type DraftDoc = { _id: "draft"; data: SiteContent; rev: number; updatedAt: Date };
type VersionDoc = { _id: string; data: SiteContent; publishedAt: Date; by: string; note: string };

/** prefix only exists so integration tests get isolated collections. */
export function createMongoContentStore(db: Db, prefix = ""): ContentStore {
  const drafts = db.collection<DraftDoc>(`${prefix}content_draft`);
  const versions = db.collection<VersionDoc>(`${prefix}content_versions`);
  const meta = { projection: { data: 0 } } as const;

  return {
    async getDraft() {
      const d = await drafts.findOne({ _id: "draft" });
      return d && { data: d.data, rev: d.rev };
    },
    async saveDraft(data, rev) {
      const now = new Date();
      if (rev === 0) {
        try {
          await drafts.insertOne({ _id: "draft", data, rev: 1, updatedAt: now });
          return { ok: true, rev: 1 };
        } catch (e) {
          if ((e as { code?: number }).code === 11000) return { ok: false };
          throw e;
        }
      }
      const r = await drafts.updateOne({ _id: "draft", rev }, { $set: { data, rev: rev + 1, updatedAt: now } });
      return r.matchedCount === 1 ? { ok: true, rev: rev + 1 } : { ok: false };
    },
    async publish(by, note, now = new Date()) {
      const d = await drafts.findOne({ _id: "draft" });
      if (!d) throw new Error("no draft to publish");
      const doc: VersionDoc = { _id: randomUUID(), data: d.data, publishedAt: now, by, note };
      await versions.insertOne(doc);
      const old = await versions.find({}, { projection: { _id: 1 } }).sort({ publishedAt: -1 }).skip(KEEP_VERSIONS).toArray();
      if (old.length) await versions.deleteMany({ _id: { $in: old.map((o) => o._id) } });
      return { id: doc._id, publishedAt: now, by, note };
    },
    async latest() {
      const v = await versions.find().sort({ publishedAt: -1 }).limit(1).next();
      return v?.data ?? null;
    },
    async versions() {
      const list = await versions.find({}, meta).sort({ publishedAt: -1 }).toArray();
      return list.map((v) => ({ id: v._id, publishedAt: v.publishedAt, by: v.by, note: v.note }));
    },
    async version(id) {
      return (await versions.findOne({ _id: id }))?.data ?? null;
    },
  };
}
```

- [ ] **Step 5: Run** `npx vitest run src/lib/content/store.test.ts` → memory PASS (mongo skipped without `MONGODB_TEST_URI`). **Commit** `feat(content): draft/version store`

### Task 7: Runtime store + `getContent()`

**Files:** Create `src/lib/content/runtime.ts`, `src/lib/content/get-content.ts`, `src/lib/content/get-content.test.ts`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it, vi } from "vitest";
import { seed } from "@/content/seed";
import { usable } from "./get-content";

// keep Auth.js and Next's cache runtime out of the unit test
vi.mock("@/lib/admin/require-admin", () => ({ isAdmin: async () => false }));
vi.mock("next/cache", () => ({ unstable_cache: (f: unknown) => f }));

describe("usable", () => {
  it("returns valid content", () => expect(usable(seed)).toEqual(seed));
  it("falls back to null for null, garbage or an unpublishable doc", () => {
    expect(usable(null)).toBeNull();
    expect(usable({ hero: 1 })).toBeNull();
    const bad = structuredClone(seed);
    bad.skills.groups[0].skills[0].match = ["Nonexistent"];
    bad.skills.groups[0].skills[0].label = "Nonexistent";
    expect(usable(bad)).toBeNull();
  });
});
```

- [ ] **Step 2: Run** → FAIL. **Step 3: Write `src/lib/content/runtime.ts`**

```ts
import { getDb } from "@/lib/mongo";
import { createMemoryContentStore, type ContentStore } from "./store";
import { createMongoContentStore } from "./store-mongo";

const g = globalThis as { __contentMemory?: ContentStore };

/** Mongo when configured; in-memory under `next dev`; null otherwise (site uses the seed). */
export async function getContentStore(): Promise<ContentStore | null> {
  const db = getDb();
  if (db) return createMongoContentStore(await db);
  if (process.env.NODE_ENV === "development") return (g.__contentMemory ??= createMemoryContentStore());
  return null;
}
```

- [ ] **Step 4: Write `src/lib/content/get-content.ts`**

```ts
import { unstable_cache } from "next/cache";
import { draftMode } from "next/headers";
import { seed } from "@/content/seed";
import { isAdmin } from "@/lib/admin/require-admin";
import { getContentStore } from "./runtime";
import { publishableContent, type SiteContent } from "./schema";

export const CONTENT_TAG = "content";

/** Only content that passes the publish schema reaches visitors; anything else means "use the seed". */
export function usable(doc: unknown): SiteContent | null {
  const r = publishableContent.safeParse(doc);
  return r.success ? r.data : null;
}

const readPublished = unstable_cache(
  async () => (await getContentStore())?.latest() ?? null,
  ["content-latest"],
  { tags: [CONTENT_TAG] },
);

/** Draft (admin preview only) → latest published → seed. Never throws. */
export async function getContent(): Promise<SiteContent> {
  try {
    // draftMode() is static-safe; isAdmin() reads cookies, so it only runs inside an active preview
    if ((await draftMode()).isEnabled && (await isAdmin())) {
      const draft = await (await getContentStore())?.getDraft();
      const parsed = draft && usable(draft.data);
      if (parsed) return parsed;
    }
    return usable(await readPublished()) ?? seed;
  } catch (e) {
    console.error("content: read failed, using seed", e);
    return seed;
  }
}
```

Note: the preview shows a draft only if it is publishable; otherwise it falls through to the published version (the editor shows the issues).

- [ ] **Step 5:** `require-admin.ts` arrives in Task 10. Until then create a temporary stub so tests compile:

```ts
// src/lib/admin/require-admin.ts (temporary; replaced in Task 10)
export async function isAdmin() {
  return false;
}
```

- [ ] **Step 6: Run** → PASS. **Commit** `feat(content): getContent with seed fallback`

### Task 8: Wire the public site to `getContent()` and `Details`

**Files:** Create `src/components/details.tsx`. Modify `src/app/[locale]/page.tsx`, `src/app/[locale]/projects/[slug]/page.tsx`, `src/components/hero/hero.tsx`, `src/components/sections/{about,projects,skills,experience,education,contact}.tsx`.

- [ ] **Step 1: Write `src/components/details.tsx`**

```tsx
import type { ResolvedField } from "@/lib/content/resolve";

/** Owner-added custom fields. Text only (React escapes it); links are https/mailto by schema. */
export function Details({ fields, className = "" }: { fields?: ResolvedField[]; className?: string }) {
  if (!fields?.length) return null;
  return (
    <dl className={`grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[max-content_1fr] ${className}`}>
      {fields.map((f) => (
        <div key={f.id} className="contents">
          <dt className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">{f.label}</dt>
          <dd className="leading-relaxed">
            {f.kind === "text" && f.text}
            {f.kind === "link" && (
              <a
                href={f.href}
                {...(f.href.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="underline decoration-coral underline-offset-4 transition-colors duration-150 hover-fine:text-coral"
              >
                {f.text}
              </a>
            )}
            {f.kind === "list" && (
              <ul className="flex flex-wrap gap-2">
                {f.items.map((it, i) => (
                  <li key={i} className="rounded-full border border-foreground/15 px-3 py-1 text-xs">
                    {it}
                  </li>
                ))}
              </ul>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
```

- [ ] **Step 2: Rewrite the data part of `src/app/[locale]/page.tsx`**

Replace the four `@/content/*` imports with:

```ts
import { getContent } from "@/lib/content/get-content";
import { pick, resolveChips, resolveFields, resolveRoles, resolveSkills, resolveSocials, resolveSteps } from "@/lib/content/resolve";
```

Inside `Home`, after `const s = t.sections;`:

```ts
  const c = await getContent();
  const hero = { ...t.hero, eyebrow: pick(c.hero.eyebrow, locale), greeting: pick(c.hero.greeting, locale), role: pick(c.hero.role, locale) };
  const about = {
    ...t.about,
    lead: pick(c.about.lead, locale),
    body: pick(c.about.body, locale),
    based: pick(c.about.based, locale),
    languages: pick(c.about.languages, locale),
    degree: pick(c.about.degree, locale),
    focus: pick(c.about.focus, locale),
  };
  const projects = c.projects.items;
```

Keep the `projectItems` mapping as is (it reads `projects`, now from content). Replace `roles`, `groups`, `steps` with:

```ts
  const roles = resolveRoles(c, locale);
  const groups = resolveSkills(c, locale);
  const steps = resolveSteps(c, locale);
  const details = (section: keyof typeof c) => resolveFields(c[section].custom, locale);
```

JSX changes:

```tsx
<Hero t={hero} chips={resolveChips(c)} details={details("hero")} />
<About t={about} title={s.about} details={details("about")} />
<Projects items={projectItems} t={t.projects} title={s.projects} details={details("projects")} />
<Skills groups={groups} title={s.skills} kicker={t.skills.kicker} t={t.skillsUi} details={details("skills")}>
<Experience roles={roles} title={s.experience} kicker={t.experienceKicker} details={details("experience")} />
<Education steps={steps} title={s.education} kicker={t.educationKicker} details={details("education")} />
<Contact t={t.contact} title={s.contact} locale={locale} email={c.contact.email} socials={resolveSocials(c)} details={details("contact")} />
```

- [ ] **Step 3: Component prop changes** (each: add the prop, import `Details` from `@/components/details` and `ResolvedField` type from `@/lib/content/resolve`, render as shown)

| Component | Prop / type change | Where `Details` renders |
|---|---|---|
| `hero.tsx` | Delete `TOOLS`, `CHIPS` and the 9 `thesvg` imports. Signature `Hero({ t, chips, details }: { t: Dictionary["hero"]; chips: ChipData[]; details?: ResolvedField[] })`; pass `chips` to `<Avatar>` where `CHIPS` was used | `<Details fields={details} className="mt-8 max-w-lg" />` directly after the role `<p>` |
| `about.tsx` | `details?: ResolvedField[]` | after the facts `<dl>` closes: `<Details fields={details} className="mt-10" />` |
| `projects.tsx` | `details?: ResolvedField[]` | after the carousel/placeholder: `<div className="mx-auto max-w-7xl px-6 md:px-12"><Details fields={details} className="mt-10" /></div>` |
| `skills.tsx` | `SkillGroupItem` gains `details?: ResolvedField[]`; each skill gains `details?: ResolvedField[]`; section prop `details?` | inside each skill `<li>`: `<Details fields={s.details} className="col-span-3" />`; after each group `</ul>`: `<Details fields={g.details} className="mt-4" />`; before `{children}`: `<Details fields={details} className="mt-10" />` |
| `experience.tsx` | `RoleItem` gains `details?: ResolvedField[]`; section prop `details?` | after the points `</ul>`: `<Details fields={r.details} className="mt-4" />`; after `</ol>`: `<Details fields={details} className="mt-10" />` |
| `education.tsx` | `StepItem` gains `details?: ResolvedField[]`; section prop `details?` | after the note `<p>` at line ~55: `<Details fields={s.details} className="mt-4" />`; after the cards list: `<Details fields={details} className="mt-10" />` |
| `contact.tsx` | Remove `@/content/links` import, `ICONS` and the three `thesvg` imports. Props `email: string; socials: { id: string; label: string; handle: string; href: string; mask: string \| null }[]; details?: ResolvedField[]`. Replace `EMAIL`→`email`, `SOCIALS`→`socials`, `iconMask(ICONS[s.id])`→`s.mask`; render the mask `<span>` only when `s.mask` | after the socials `</ul>` (line ~62): `<Details fields={details} className="mt-8" />` |

Experience and education list keys: switch to stable `key` values only if they collide; leave as is otherwise.

- [ ] **Step 4: Case study page `src/app/[locale]/projects/[slug]/page.tsx`**

```ts
import { Details } from "@/components/details";
import { getContent } from "@/lib/content/get-content";
import { pick, resolveFields } from "@/lib/content/resolve";

export const dynamicParams = true; // projects added in the manager render on first request

export async function generateStaticParams() {
  const projects = (await getContent()).projects.items;
  return locales.flatMap((locale) => projects.map((p) => ({ locale, slug: p.slug })));
}
```

In `generateMetadata` and `CaseStudy`, replace `projects` with `const projects = (await getContent()).projects.items;` and `project.summary[locale]` / `project.description[locale]` with `pick(project.summary, locale)` / `pick(project.description, locale)`. After the stack list section add `<Details fields={resolveFields(project.custom, locale)} className="mt-12" />`. Unknown slug still hits `notFound()`.

- [ ] **Step 5: Verify**

Run: `npm test && npx tsc --noEmit && npm run lint` → all pass.
Run: `npm run build` → succeeds; `/en`, `/ja` and the 7×2 case studies are prerendered (●/SSG).
Then `npm run start`, open `/en` and `/ja` in Claude in Chrome: page looks identical to before (hero chips, skills icons, contact icons). Lighthouse mobile perf ≥ 90 on `/en`.

- [ ] **Step 6: Commit** `feat: public site reads managed content with seed fallback`

---

## Milestone 2 — Authentication

### Task 9: Allowlist

**Files:** Create `src/lib/admin/allow.ts`, `src/lib/admin/allow.test.ts`.

- [ ] **Step 1: Install pinned** `npm i -E next-auth@5.0.0-beta.32` then `npm audit` → 0 vulnerabilities (stop and report if not).
- [ ] **Step 2: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import { identityFromProfile, isAllowed } from "./allow";

const env = { googleEmail: "Owner@Gmail.com", githubId: "123456" };

describe("isAllowed", () => {
  it("allows the verified owner gmail, case-insensitive", () => {
    expect(isAllowed({ provider: "google", id: "g1", email: "owner@gmail.com", emailVerified: true }, env)).toBe(true);
  });
  it("rejects unverified or different gmail", () => {
    expect(isAllowed({ provider: "google", id: "g1", email: "owner@gmail.com", emailVerified: false }, env)).toBe(false);
    expect(isAllowed({ provider: "google", id: "g1", email: "other@gmail.com", emailVerified: true }, env)).toBe(false);
  });
  it("allows github only by numeric id", () => {
    expect(isAllowed({ provider: "github", id: "123456" }, env)).toBe(true);
    expect(isAllowed({ provider: "github", id: "999", email: "owner@gmail.com", emailVerified: true }, env)).toBe(false);
  });
  it("rejects unknown providers, null and empty config", () => {
    expect(isAllowed({ provider: "twitter", id: "123456" }, env)).toBe(false);
    expect(isAllowed(null, env)).toBe(false);
    expect(isAllowed({ provider: "github", id: "123456" }, {})).toBe(false);
    expect(isAllowed({ provider: "google", id: "g", email: "", emailVerified: true }, { googleEmail: "" })).toBe(false);
  });
  it("rejects a non-numeric configured github id", () => {
    expect(isAllowed({ provider: "github", id: "Developer2925" }, { githubId: "Developer2925" })).toBe(false);
  });
});

describe("identityFromProfile", () => {
  it("maps google and github profiles", () => {
    expect(identityFromProfile("google", { sub: "abc", email: "a@b.co", email_verified: true })).toEqual({
      provider: "google", id: "abc", email: "a@b.co", emailVerified: true,
    });
    expect(identityFromProfile("github", { id: 42, login: "Developer2925", email: "x@y.z" })).toEqual({
      provider: "github", id: "42", email: null, emailVerified: false,
    });
  });
});
```

- [ ] **Step 3: Run** → FAIL. **Step 4: Write `src/lib/admin/allow.ts`**

```ts
export type AdminIdentity = { provider: string; id: string; email?: string | null; emailVerified?: boolean };
export type AllowEnv = { googleEmail?: string; githubId?: string };

export const allowEnv = (): AllowEnv => ({ googleEmail: process.env.ADMIN_GOOGLE_EMAIL, githubId: process.env.ADMIN_GITHUB_ID });

/** The only access rule. Google: verified email match. GitHub: numeric id match (usernames can be re-registered). */
export function isAllowed(who: AdminIdentity | null | undefined, env: AllowEnv = allowEnv()): boolean {
  if (!who) return false;
  const email = env.googleEmail?.trim().toLowerCase();
  const gh = env.githubId?.trim();
  if (who.provider === "google") return !!email && who.emailVerified === true && who.email?.toLowerCase() === email;
  if (who.provider === "github") return !!gh && /^\d+$/.test(gh) && who.id === gh;
  return false;
}

export function identityFromProfile(provider: string, profile: Record<string, unknown>): AdminIdentity {
  if (provider === "google")
    return { provider, id: String(profile.sub), email: typeof profile.email === "string" ? profile.email : null, emailVerified: profile.email_verified === true };
  // GitHub email is not used for access, so it is not kept
  return { provider, id: String(profile.id), email: null, emailVerified: false };
}

export const adminConfigured = () => !!process.env.AUTH_SECRET && !!(process.env.ADMIN_GOOGLE_EMAIL || process.env.ADMIN_GITHUB_ID);
```

- [ ] **Step 5: Run** → PASS. **Commit** `feat(admin): env allowlist for Google and GitHub`

### Task 10: Auth.js config, route, `requireAdmin`

**Files:** Create `src/auth.ts`, `src/app/api/auth/[...nextauth]/route.ts`. Replace `src/lib/admin/require-admin.ts`.

- [ ] **Step 1: Write `src/auth.ts`**

```ts
import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { identityFromProfile, isAllowed, type AdminIdentity } from "@/lib/admin/allow";

declare module "next-auth" {
  interface Session {
    admin?: AdminIdentity;
  }
}
declare module "next-auth/jwt" {
  interface JWT {
    admin?: AdminIdentity;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google, GitHub], // AUTH_GOOGLE_ID/SECRET, AUTH_GITHUB_ID/SECRET from env
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/admin/login", error: "/admin/login" },
  callbacks: {
    // no session is ever issued to anyone outside the allowlist
    signIn: ({ account, profile }) => !!account && !!profile && isAllowed(identityFromProfile(account.provider, profile)),
    jwt({ token, account, profile }) {
      if (account && profile) token.admin = identityFromProfile(account.provider, profile);
      return token;
    },
    session({ session, token }) {
      session.admin = token.admin;
      return session;
    },
  },
});
```

- [ ] **Step 2: Write `src/app/api/auth/[...nextauth]/route.ts`**

```ts
import { handlers } from "@/auth";

export const { GET, POST } = handlers;
```

- [ ] **Step 3: Replace `src/lib/admin/require-admin.ts`**

```ts
import { auth } from "@/auth";
import { isAllowed, type AdminIdentity } from "./allow";

export class AdminError extends Error {}

/** The security boundary: call at the top of every admin page, server action and route handler. */
export async function requireAdmin(): Promise<AdminIdentity> {
  const session = await auth().catch(() => null); // missing AUTH_SECRET etc. fails closed
  if (!session?.admin || !isAllowed(session.admin)) throw new AdminError("forbidden");
  return session.admin;
}

export async function isAdmin(): Promise<boolean> {
  return requireAdmin().then(() => true, () => false);
}
```

- [ ] **Step 4: Run** `npx tsc --noEmit && npm test` → pass. **Commit** `feat(admin): Auth.js with Google and GitHub`

### Task 11: Routing, headers, robots

**Files:** Modify `src/middleware.ts`, `next.config.ts`. Create `src/app/robots.ts`, `src/middleware.test.ts`.

- [ ] **Step 1: Write the failing test `src/middleware.test.ts`**

```ts
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";
import { config } from "./middleware";

const matches = (url: string) => unstable_doesMiddlewareMatch({ config, url });

describe("middleware matcher", () => {
  it("handles public pages", () => {
    expect(matches("/")).toBe(true);
    expect(matches("/projects/x")).toBe(true);
  });
  it("skips admin, auth and api", () => {
    expect(matches("/admin")).toBe(false);
    expect(matches("/admin/repos")).toBe(false);
    expect(matches("/api/auth/signin")).toBe(false);
  });
});
```

- [ ] **Step 2: Run** → FAIL on `/admin`. **Step 3:** In `src/middleware.ts` set

```ts
export const config = {
  // skip Next internals, API routes, the admin app and anything with a file extension
  matcher: ["/((?!_next|api|admin(?:/|$)|.*\\..*).*)"],
};
```

- [ ] **Step 4: `next.config.ts`** — build the CSP from a function and add an admin entry after the global one (the later match wins per key):

```ts
const csp = (formAction = "'self'") =>
  [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${isDev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    `form-action ${formAction}`,
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");

// sign-in forms redirect to the OAuth providers
const adminHeaders = [
  { key: "Content-Security-Policy", value: csp("'self' https://accounts.google.com https://github.com") },
  { key: "Cache-Control", value: "private, no-store" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];
```

`headers()` returns the existing `/:path*` entry (using `csp()`), plus `{ source: "/admin/:path*", headers: adminHeaders }`, `{ source: "/admin", headers: adminHeaders }`, `{ source: "/api/auth/:path*", headers: adminHeaders }`.

- [ ] **Step 5: Write `src/app/robots.ts`**

```ts
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] } };
}
```

- [ ] **Step 6: Run** `npm test` → PASS. **Commit** `feat(admin): route, header and robots rules for /admin`

---

## Milestone 3 — Admin UI

### Task 12: HeroUI shell, login, public-bundle guard

**Files:** Create `src/app/admin/layout.tsx`, `src/app/admin/admin.css`, `src/app/admin/login/page.tsx`, `src/app/admin/(app)/layout.tsx`, `src/lib/admin/no-heroui.test.ts`.

- [ ] **Step 1: Install pinned** `npm i -E @heroui/react@3.2.7 @heroui/styles@3.2.7`; install any missing peer listed by npm with `-E`. `npm audit` → 0.
- [ ] **Step 2: Write the guard test `src/lib/admin/no-heroui.test.ts`**

```ts
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|css)$/.test(p) ? [p] : [];
  });

describe("public bundle", () => {
  it("never imports HeroUI", () => {
    const files = [...walk("src/components"), ...walk("src/app/[locale]"), "src/app/globals.css"];
    expect(files.filter((f) => readFileSync(f, "utf8").includes("@heroui/"))).toEqual([]);
  });
});
```

- [ ] **Step 3: Run** → PASS (guard holds before and after; it protects future edits).
- [ ] **Step 4: Write `src/app/admin/admin.css`**

```css
@import "tailwindcss";
@import "@heroui/styles";

/* match the site: coral accent on charcoal */
:root,
.dark {
  --accent: #f26a4b;
  --accent-foreground: #141414;
}
```

- [ ] **Step 5: Write `src/app/admin/layout.tsx`** (root layout for the admin tree)

```tsx
import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = { title: "Portfolio manager", robots: { index: false, follow: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" data-theme="dark">
      <body className="min-h-svh bg-background text-foreground antialiased">{children}</body>
    </html>
  );
}
```

- [ ] **Step 6: Write `src/app/admin/login/page.tsx`**

```tsx
import { Button } from "@heroui/react";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { adminConfigured } from "@/lib/admin/allow";
import { isAdmin } from "@/lib/admin/require-admin";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!adminConfigured()) return <main className="grid min-h-svh place-items-center p-6">Manager is not configured.</main>;
  if (await isAdmin()) redirect("/admin");
  const { error } = await searchParams;
  const go = (provider: "google" | "github") => async () => {
    "use server";
    await signIn(provider, { redirectTo: "/admin" });
  };
  return (
    <main className="grid min-h-svh place-items-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <h1 className="text-2xl font-semibold">Portfolio manager</h1>
        {error && (
          <p role="alert" className="text-sm text-danger">
            Access denied. Only the site owner can sign in.
          </p>
        )}
        <form action={go("google")}>
          <Button type="submit" className="w-full">Continue with Google</Button>
        </form>
        <form action={go("github")}>
          <Button type="submit" variant="secondary" className="w-full">Continue with GitHub</Button>
        </form>
      </div>
    </main>
  );
}
```

- [ ] **Step 7: Write `src/app/admin/(app)/layout.tsx`** (gate + nav; UX only — actions re-check)

```tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/auth";
import { isAdmin } from "@/lib/admin/require-admin";

const NAV = [
  ["/admin", "Content"],
  ["/admin/repos", "Repositories"],
  ["/admin/inbox", "Inbox"],
  ["/admin/versions", "Versions"],
] as const;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect("/admin/login");
  return (
    <div className="grid min-h-svh md:grid-cols-[14rem_1fr]">
      <nav aria-label="Manager" className="border-b border-separator p-4 md:border-b-0 md:border-r">
        <ul className="flex gap-2 overflow-x-auto md:flex-col">
          {NAV.map(([href, label]) => (
            <li key={href}>
              <Link href={href} className="block rounded-lg px-3 py-2 text-sm hover:bg-surface">{label}</Link>
            </li>
          ))}
          <li>
            <a href="/en" className="block rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface">View site</a>
          </li>
          <li>
            <form action={async () => { "use server"; await signOut({ redirectTo: "/admin/login" }); }}>
              <button type="submit" className="w-full rounded-lg px-3 py-2 text-left text-sm text-muted hover:bg-surface">Sign out</button>
            </form>
          </li>
        </ul>
      </nav>
      <main className="min-w-0 p-4 md:p-8">{children}</main>
    </div>
  );
}
```

- [ ] **Step 8: Verify** `npm run dev`, open `/admin` → redirects to `/admin/login`; `/en` unchanged (DevTools: no HeroUI CSS). **Commit** `feat(admin): HeroUI shell and login`

### Task 13: Server actions for content

**Files:** Create `src/app/admin/actions.ts`, `src/lib/content/diff.ts`, `src/lib/content/diff.test.ts`.

- [ ] **Step 1: Write the failing diff test**

```ts
import { describe, expect, it } from "vitest";
import { diffPaths } from "./diff";

describe("diffPaths", () => {
  it("lists changed leaves with before/after", () => {
    expect(diffPaths({ a: { en: "x", ja: "y" }, b: [1, 2] }, { a: { en: "x", ja: "z" }, b: [1] })).toEqual([
      { path: "a.ja", before: "y", after: "z" },
      { path: "b.1", before: "2", after: "" },
    ]);
  });
  it("is empty for equal values", () => expect(diffPaths({ a: [1] }, { a: [1] })).toEqual([]));
});
```

- [ ] **Step 2: Run** → FAIL. **Step 3: Write `src/lib/content/diff.ts`**

```ts
export type Change = { path: string; before: string; after: string };

const leaf = (v: unknown) => (v === undefined ? "" : typeof v === "string" ? v : JSON.stringify(v));

/** Changed leaf paths between two JSON values (objects and arrays walked by key/index). */
export function diffPaths(a: unknown, b: unknown, path = ""): Change[] {
  const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object";
  if (isObj(a) && isObj(b) && Array.isArray(a) === Array.isArray(b)) {
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
    return keys.flatMap((k) => diffPaths(a[k], b[k], path ? `${path}.${k}` : k));
  }
  return leaf(a) === leaf(b) ? [] : [{ path, before: leaf(a), after: leaf(b) }];
}
```

- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Write `src/app/admin/actions.ts`**

```ts
"use server";

import { revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin/require-admin";
import { CONTENT_TAG } from "@/lib/content/get-content";
import { getContentStore } from "@/lib/content/runtime";
import { draftContent, publishableContent } from "@/lib/content/schema";

const MAX_BYTES = 512_000;
export type Issue = { path: string; message: string };
export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string; issues?: Issue[] };

const issuesOf = (e: { issues: { path: PropertyKey[]; message: string }[] }) =>
  e.issues.slice(0, 50).map((i) => ({ path: i.path.map(String).join("."), message: i.message }));

async function store() {
  const s = await getContentStore();
  if (!s) throw new Error("content storage is not configured");
  return s;
}

export async function saveDraft(input: unknown, rev: number): Promise<ActionResult<{ rev: number }>> {
  await requireAdmin();
  if (!Number.isInteger(rev) || rev < 0) return { ok: false, error: "Bad revision" };
  if (Buffer.byteLength(JSON.stringify(input ?? null)) > MAX_BYTES) return { ok: false, error: "Content is larger than 512 KB" };
  const parsed = draftContent.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Some fields are invalid", issues: issuesOf(parsed.error) };
  const r = await (await store()).saveDraft(parsed.data, rev);
  return r.ok ? { ok: true, data: { rev: r.rev } } : { ok: false, error: "Saved elsewhere since you opened this page. Reload to continue." };
}

export async function publish(note: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const n = typeof note === "string" ? note.trim().slice(0, 200) : "";
  const s = await store();
  const draft = await s.getDraft();
  if (!draft) return { ok: false, error: "Nothing to publish" };
  const parsed = publishableContent.safeParse(draft.data);
  if (!parsed.success) return { ok: false, error: "Fix these before publishing", issues: issuesOf(parsed.error) };
  await s.publish(admin.provider, n);
  revalidateTag(CONTENT_TAG);
  return { ok: true, data: null };
}

export async function rollback(id: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) return { ok: false, error: "Unknown version" };
  const s = await store();
  const data = await s.version(id);
  if (!data) return { ok: false, error: "Unknown version" };
  const saved = await s.saveDraft(data, (await s.getDraft())?.rev ?? 0);
  if (!saved.ok) return { ok: false, error: "Draft changed meanwhile. Try again." };
  await s.publish(admin.provider, `Rollback to ${id.slice(0, 8)}`);
  revalidateTag(CONTENT_TAG);
  return { ok: true, data: null };
}
```

- [ ] **Step 6: Write `src/app/admin/actions.test.ts`** (auth gate on every action)

```ts
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/admin/require-admin", () => ({ requireAdmin: vi.fn(async () => { throw new Error("forbidden"); }) }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), unstable_cache: (f: unknown) => f }));

describe("admin actions without a session", () => {
  it("all reject before touching storage", async () => {
    const a = await import("./actions");
    await expect(a.saveDraft({}, 0)).rejects.toThrow("forbidden");
    await expect(a.publish("")).rejects.toThrow("forbidden");
    await expect(a.rollback("x")).rejects.toThrow("forbidden");
  });
});
```

- [ ] **Step 7: Run** `npm test` → PASS. **Commit** `feat(admin): save, publish and rollback actions`

### Task 14: Editor field primitives

**Files:** Create `src/app/admin/(app)/editor/fields.tsx`.

- [ ] **Step 1: Write `fields.tsx`**

```tsx
"use client";

import { AlertDialog, Button, Input, Label, ListBox, Select, TextArea, TextField } from "@heroui/react";
import type { IconKey } from "@/content/icon-keys";
import type { CustomField, Localized } from "@/lib/content/schema";

export const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().replaceAll("-", "").slice(0, 10)}`;

type LTextProps = { label: string; value: Localized; onChange: (v: Localized) => void; max: number; multiline?: boolean };

/** EN and JA side by side (stacked on mobile). EN required; empty JA warns only. */
export function LText({ label, value, onChange, max, multiline }: LTextProps) {
  const Field = multiline ? TextArea : Input;
  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      {(["en", "ja"] as const).map((lang) => (
        <TextField key={lang} value={value[lang]} onChange={(v) => onChange({ ...value, [lang]: v })} isRequired={lang === "en"} maxLength={max}>
          <Label className="text-xs uppercase text-muted">{lang}</Label>
          <Field />
          {lang === "ja" && !value.ja.trim() && <p className="text-xs text-warning">Empty — the site shows the English text.</p>}
        </TextField>
      ))}
    </fieldset>
  );
}

export function Text({ label, value, onChange, max, type = "text" }: { label: string; value: string; onChange: (v: string) => void; max: number; type?: string }) {
  return (
    <TextField value={value} onChange={onChange} maxLength={max} type={type}>
      <Label>{label}</Label>
      <Input />
    </TextField>
  );
}

/** Comma-separated list, e.g. stack or match names. */
export function Tags({ label, value, onChange }: { label: string; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <TextField value={value.join(", ")} onChange={(v) => onChange(v.split(",").map((s) => s.trim()).filter(Boolean))}>
      <Label>{label}</Label>
      <Input />
      <p className="text-xs text-muted">Separate with commas.</p>
    </TextField>
  );
}

export function IconPick({ value, onChange, keys, allowNone }: { value: IconKey | null; onChange: (v: IconKey | null) => void; keys: readonly IconKey[]; allowNone?: boolean }) {
  return (
    <Select value={value ?? "none"} onChange={(k) => onChange(k === "none" ? null : (k as IconKey))}>
      <Label>Icon</Label>
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {allowNone && <ListBox.Item id="none" textValue="None">None<ListBox.ItemIndicator /></ListBox.Item>}
          {keys.map((k) => (
            <ListBox.Item key={k} id={k} textValue={k}>
              {k}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

/** Confirmed delete. Destructive actions always ask. */
export function RemoveButton({ what, onConfirm }: { what: string; onConfirm: () => void }) {
  return (
    <AlertDialog>
      <Button size="sm" variant="danger" aria-label={`Remove ${what}`}>Remove</Button>
      <AlertDialog.Backdrop>
        <AlertDialog.Container>
          <AlertDialog.Dialog className="sm:max-w-[400px]">
            <AlertDialog.Header>
              <AlertDialog.Heading>Remove {what}?</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>
              <p>It disappears from the draft. The live site changes only when you publish.</p>
            </AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="tertiary">Cancel</Button>
              <Button slot="close" variant="danger" onPress={onConfirm}>Remove</Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}

type ItemListProps<T> = {
  title: string;
  items: T[];
  onChange: (items: T[]) => void;
  create: () => T;
  name: (item: T) => string;
  render: (item: T, set: (next: T) => void) => React.ReactNode;
  max: number;
};

/** Cards with add / move up / move down / remove. */
export function ItemList<T>({ title, items, onChange, create, name, render, max }: ItemListProps<T>) {
  const move = (i: number, d: -1 | 1) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{title}</h3>
        <Button size="sm" isDisabled={items.length >= max} onPress={() => onChange([...items, create()])}>Add</Button>
      </div>
      {items.map((item, i) => (
        <article key={i} className="space-y-4 rounded-2xl border border-separator p-4">
          <header className="flex flex-wrap items-center gap-2">
            <h4 className="mr-auto font-medium">{name(item) || "Untitled"}</h4>
            <Button size="sm" variant="tertiary" isDisabled={i === 0} onPress={() => move(i, -1)} aria-label={`Move ${name(item)} up`}>↑</Button>
            <Button size="sm" variant="tertiary" isDisabled={i === items.length - 1} onPress={() => move(i, 1)} aria-label={`Move ${name(item)} down`}>↓</Button>
            <RemoveButton what={name(item) || "item"} onConfirm={() => onChange(items.filter((_, j) => j !== i))} />
          </header>
          {render(item, (next) => onChange(items.map((x, j) => (j === i ? next : x))))}
        </article>
      ))}
    </section>
  );
}

export function LList({ label, value, onChange, max }: { label: string; value: Localized[]; onChange: (v: Localized[]) => void; max: number }) {
  return (
    <ItemList
      title={label}
      items={value}
      onChange={onChange}
      max={max}
      create={() => ({ en: "", ja: "" })}
      name={(v) => v.en.slice(0, 40)}
      render={(v, set) => <LText label="Text" value={v} onChange={set} max={400} multiline />}
    />
  );
}

const EMPTY = { en: "", ja: "" };

/** Owner-defined fields: text, link or list. */
export function CustomFields({ value, onChange }: { value: CustomField[]; onChange: (v: CustomField[]) => void }) {
  return (
    <ItemList
      title="Custom fields"
      items={value}
      onChange={onChange}
      max={12}
      create={() => ({ id: newId("field"), label: { ...EMPTY }, value: { kind: "text", text: { ...EMPTY } } })}
      name={(f) => f.label.en}
      render={(f, set) => (
        <div className="space-y-4">
          <LText label="Label" value={f.label} onChange={(label) => set({ ...f, label })} max={60} />
          <Select
            value={f.value.kind}
            onChange={(k) =>
              set({
                ...f,
                value: k === "link" ? { kind: "link", href: "https://", text: { ...EMPTY } } : k === "list" ? { kind: "list", items: [] } : { kind: "text", text: { ...EMPTY } },
              })
            }
          >
            <Label>Type</Label>
            <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
            <Select.Popover>
              <ListBox>
                {["text", "link", "list"].map((k) => (
                  <ListBox.Item key={k} id={k} textValue={k}>{k}<ListBox.ItemIndicator /></ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
          {f.value.kind === "text" && <LText label="Value" value={f.value.text} onChange={(text) => set({ ...f, value: { kind: "text", text } })} max={600} multiline />}
          {f.value.kind === "link" && (
            <>
              <Text label="URL (https:// or mailto:)" value={f.value.href} onChange={(href) => f.value.kind === "link" && set({ ...f, value: { ...f.value, href } })} max={300} />
              <LText label="Link text" value={f.value.text} onChange={(text) => f.value.kind === "link" && set({ ...f, value: { ...f.value, text } })} max={120} />
            </>
          )}
          {f.value.kind === "list" && <LList label="Items" value={f.value.items} onChange={(items) => set({ ...f, value: { kind: "list", items } })} max={20} />}
        </div>
      )}
    />
  );
}
```

Before writing: confirm `Input`/`TextArea` accept being children of `TextField` with no props and that `Select` `value`/`onChange` match v3.2.7 via `mcp__heroui-react__get_component_docs` for `TextArea`, `Button` (variants `primary|secondary|tertiary|danger|ghost`, `size`, `onPress`, `isDisabled`). Adjust prop names only if the docs differ.

- [ ] **Step 2: Run** `npx tsc --noEmit` → pass. **Commit** `feat(admin): editor field primitives`

### Task 15: Section editors + editor shell

**Files:** Create `src/app/admin/(app)/editor/sections.tsx`, `src/app/admin/(app)/editor/editor.tsx`, `src/app/admin/(app)/editor/publish-dialog.tsx`, `src/app/admin/(app)/page.tsx`.

- [ ] **Step 1: Write `sections.tsx`**

```tsx
"use client";

import type { IconKey } from "@/content/icon-keys";
import type { SiteContent } from "@/lib/content/schema";
import { CustomFields, IconPick, ItemList, LList, LText, Tags, Text, newId } from "./fields";

const E = { en: "", ja: "" };
export type Edit = (fn: (d: SiteContent) => void) => void;
type P = { c: SiteContent; edit: Edit; icons: readonly IconKey[] };

export function HeroEditor({ c, edit, icons }: P) {
  const h = c.hero;
  return (
    <div className="space-y-8">
      <LText label="Eyebrow" value={h.eyebrow} onChange={(v) => edit((d) => void (d.hero.eyebrow = v))} max={120} />
      <LText label="Greeting" value={h.greeting} onChange={(v) => edit((d) => void (d.hero.greeting = v))} max={80} />
      <LText label="Role" value={h.role} onChange={(v) => edit((d) => void (d.hero.role = v))} max={300} multiline />
      <ItemList
        title="Tool chips"
        items={h.tools}
        max={12}
        onChange={(v) => edit((d) => void (d.hero.tools = v))}
        create={() => ({ id: newId("tool"), label: "", icon: icons[0] })}
        name={(t) => t.label}
        render={(t, set) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <Text label="Label" value={t.label} onChange={(label) => set({ ...t, label })} max={40} />
            <IconPick value={t.icon} keys={icons} onChange={(icon) => icon && set({ ...t, icon })} />
          </div>
        )}
      />
      <CustomFields value={h.custom} onChange={(v) => edit((d) => void (d.hero.custom = v))} />
    </div>
  );
}

export function AboutEditor({ c, edit }: P) {
  const a = c.about;
  const keys = [["lead", "Lead", 200], ["body", "Body", 1200], ["based", "Based in", 80], ["languages", "Languages", 160], ["degree", "Degree", 160], ["focus", "Focus", 160]] as const;
  return (
    <div className="space-y-8">
      {keys.map(([k, label, max]) => (
        <LText key={k} label={label} value={a[k]} onChange={(v) => edit((d) => void (d.about[k] = v))} max={max} multiline={max > 200} />
      ))}
      <CustomFields value={a.custom} onChange={(v) => edit((d) => void (d.about.custom = v))} />
    </div>
  );
}

export function ProjectsEditor({ c, edit }: P) {
  return (
    <div className="space-y-8">
      <ItemList
        title="Projects"
        items={c.projects.items}
        max={30}
        onChange={(v) => edit((d) => void (d.projects.items = v))}
        create={() => ({ slug: newId("project").toLowerCase(), title: "", lines: ["", ""], kind: "personal", year: String(new Date().getFullYear()), summary: { ...E }, description: { ...E }, stack: [], custom: [] })}
        name={(p) => p.title}
        render={(p, set) => (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Text label="Title" value={p.title} onChange={(title) => set({ ...p, title })} max={80} />
              <Text label="URL slug (a-z, 0-9, -)" value={p.slug} onChange={(slug) => set({ ...p, slug })} max={48} />
              <Text label="Carousel line 1" value={p.lines[0]} onChange={(l) => set({ ...p, lines: [l, p.lines[1]] })} max={24} />
              <Text label="Carousel line 2" value={p.lines[1]} onChange={(l) => set({ ...p, lines: [p.lines[0], l] })} max={24} />
              <Text label="Year" value={p.year} onChange={(year) => set({ ...p, year })} max={4} />
              <Text label="Kind (professional / personal)" value={p.kind} onChange={(k) => (k === "professional" || k === "personal") && set({ ...p, kind: k })} max={12} />
            </div>
            <LText label="Summary" value={p.summary} onChange={(summary) => set({ ...p, summary })} max={200} />
            <LText label="Description" value={p.description} onChange={(description) => set({ ...p, description })} max={2000} multiline />
            <Tags label="Stack" value={p.stack} onChange={(stack) => set({ ...p, stack })} />
            <CustomFields value={p.custom} onChange={(custom) => set({ ...p, custom })} />
          </div>
        )}
      />
      <CustomFields value={c.projects.custom} onChange={(v) => edit((d) => void (d.projects.custom = v))} />
    </div>
  );
}

export function SkillsEditor({ c, edit, icons }: P) {
  return (
    <div className="space-y-8">
      <ItemList
        title="Skill groups"
        items={c.skills.groups}
        max={8}
        onChange={(v) => edit((d) => void (d.skills.groups = v))}
        create={() => ({ id: newId("group"), title: { ...E }, skills: [], custom: [] })}
        name={(g) => g.title.en}
        render={(g, set) => (
          <div className="space-y-4">
            <LText label="Group title" value={g.title} onChange={(title) => set({ ...g, title })} max={60} />
            <ItemList
              title="Skills"
              items={g.skills}
              max={30}
              onChange={(skills) => set({ ...g, skills })}
              create={() => ({ id: newId("skill"), label: "", icon: null, level: 50, match: [], custom: [] })}
              name={(s) => s.label}
              render={(s, setS) => (
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Text label="Label" value={s.label} onChange={(label) => setS({ ...s, label })} max={40} />
                    <Text label="Level 0–100" type="number" value={String(s.level)} onChange={(v) => setS({ ...s, level: Math.max(0, Math.min(100, Math.round(Number(v) || 0))) })} max={3} />
                    <IconPick value={s.icon} keys={icons} allowNone onChange={(icon) => setS({ ...s, icon })} />
                  </div>
                  <Tags label="Counts as (project stack names)" value={s.match} onChange={(match) => setS({ ...s, match })} />
                  <CustomFields value={s.custom} onChange={(custom) => setS({ ...s, custom })} />
                </div>
              )}
            />
            <CustomFields value={g.custom} onChange={(custom) => set({ ...g, custom })} />
          </div>
        )}
      />
      <ItemList
        title="Evidence (skills not in any project stack)"
        items={c.skills.evidence}
        max={40}
        onChange={(v) => edit((d) => void (d.skills.evidence = v))}
        create={() => ({ name: "", source: "" })}
        name={(e) => e.name}
        render={(e, set) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <Text label="Skill name" value={e.name} onChange={(name) => set({ ...e, name })} max={60} />
            <Text label="Source" value={e.source} onChange={(source) => set({ ...e, source })} max={160} />
          </div>
        )}
      />
      <CustomFields value={c.skills.custom} onChange={(v) => edit((d) => void (d.skills.custom = v))} />
    </div>
  );
}

export function ExperienceEditor({ c, edit }: P) {
  return (
    <div className="space-y-8">
      <ItemList
        title="Roles"
        items={c.experience.items}
        max={20}
        onChange={(v) => edit((d) => void (d.experience.items = v))}
        create={() => ({ id: newId("role"), company: { ...E }, title: { ...E }, period: { ...E }, place: { ...E }, points: [], custom: [] })}
        name={(r) => r.company.en}
        render={(r, set) => (
          <div className="space-y-4">
            <LText label="Company" value={r.company} onChange={(company) => set({ ...r, company })} max={120} />
            <LText label="Title" value={r.title} onChange={(title) => set({ ...r, title })} max={120} />
            <LText label="Period" value={r.period} onChange={(period) => set({ ...r, period })} max={60} />
            <LText label="Place" value={r.place} onChange={(place) => set({ ...r, place })} max={80} />
            <LList label="Points" value={r.points} onChange={(points) => set({ ...r, points })} max={10} />
            <CustomFields value={r.custom} onChange={(custom) => set({ ...r, custom })} />
          </div>
        )}
      />
      <CustomFields value={c.experience.custom} onChange={(v) => edit((d) => void (d.experience.custom = v))} />
    </div>
  );
}

export function EducationEditor({ c, edit }: P) {
  return (
    <div className="space-y-8">
      <ItemList
        title="Steps (most recent first)"
        items={c.education.items}
        max={20}
        onChange={(v) => edit((d) => void (d.education.items = v))}
        create={() => ({ id: newId("step"), school: { ...E }, degree: { ...E }, period: "", note: { ...E }, custom: [] })}
        name={(s) => s.school.en}
        render={(s, set) => (
          <div className="space-y-4">
            <LText label="School" value={s.school} onChange={(school) => set({ ...s, school })} max={160} />
            <LText label="Degree" value={s.degree} onChange={(degree) => set({ ...s, degree })} max={160} />
            <Text label="Period" value={s.period} onChange={(period) => set({ ...s, period })} max={40} />
            <LText label="Note" value={s.note} onChange={(note) => set({ ...s, note })} max={400} multiline />
            <CustomFields value={s.custom} onChange={(custom) => set({ ...s, custom })} />
          </div>
        )}
      />
      <CustomFields value={c.education.custom} onChange={(v) => edit((d) => void (d.education.custom = v))} />
    </div>
  );
}

export function ContactEditor({ c, edit, icons }: P) {
  return (
    <div className="space-y-8">
      <Text label="Email" type="email" value={c.contact.email} onChange={(v) => edit((d) => void (d.contact.email = v))} max={120} />
      <ItemList
        title="Social links"
        items={c.contact.socials}
        max={8}
        onChange={(v) => edit((d) => void (d.contact.socials = v))}
        create={() => ({ id: newId("social"), label: "", handle: "", href: "https://", icon: null })}
        name={(s) => s.label}
        render={(s, set) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <Text label="Label" value={s.label} onChange={(label) => set({ ...s, label })} max={30} />
            <Text label="Handle" value={s.handle} onChange={(handle) => set({ ...s, handle })} max={60} />
            <Text label="URL (https://)" value={s.href} onChange={(href) => set({ ...s, href })} max={300} />
            <IconPick value={s.icon} keys={icons} allowNone onChange={(icon) => set({ ...s, icon })} />
          </div>
        )}
      />
      <CustomFields value={c.contact.custom} onChange={(v) => edit((d) => void (d.contact.custom = v))} />
    </div>
  );
}
```

- [ ] **Step 2: Write `publish-dialog.tsx`**

```tsx
"use client";

import { Button, Input, Label, Modal, TextField } from "@heroui/react";
import { useState } from "react";
import { diffPaths } from "@/lib/content/diff";
import type { SiteContent } from "@/lib/content/schema";

export function PublishDialog({ draft, published, onPublish, disabled }: { draft: SiteContent; published: SiteContent; onPublish: (note: string) => Promise<void>; disabled: boolean }) {
  const [note, setNote] = useState("");
  const changes = diffPaths(published, draft);
  return (
    <Modal>
      <Button isDisabled={disabled}>Publish</Button>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-2xl">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Publish {changes.length} change{changes.length === 1 ? "" : "s"}?</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="max-h-[60svh] space-y-3 overflow-y-auto">
              {changes.length === 0 && <p>The draft matches the live site.</p>}
              {changes.slice(0, 200).map((ch) => (
                <div key={ch.path} className="rounded-lg border border-separator p-3 text-sm">
                  <p className="font-mono text-xs text-muted">{ch.path}</p>
                  <p className="mt-1 text-danger line-through">{ch.before || "—"}</p>
                  <p className="text-success">{ch.after || "—"}</p>
                </div>
              ))}
              <TextField value={note} onChange={setNote} maxLength={200}>
                <Label>Note (optional)</Label>
                <Input />
              </TextField>
            </Modal.Body>
            <Modal.Footer>
              <Button slot="close" variant="tertiary">Cancel</Button>
              <Button slot="close" isDisabled={changes.length === 0} onPress={() => onPublish(note)}>Publish now</Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
```

Confirm the `Modal` compound names with `get_component_docs(["Modal"])` before writing (they mirror `AlertDialog` in v3).

- [ ] **Step 3: Write `editor.tsx`**

```tsx
"use client";

import { Button } from "@heroui/react";
import { useEffect, useState, useTransition } from "react";
import type { IconKey } from "@/content/icon-keys";
import type { SiteContent } from "@/lib/content/schema";
import { publish, saveDraft, type Issue } from "../../actions";
import { PublishDialog } from "./publish-dialog";
import { AboutEditor, ContactEditor, EducationEditor, ExperienceEditor, HeroEditor, ProjectsEditor, SkillsEditor, type Edit } from "./sections";

const SECTIONS = [
  ["hero", "Hero", HeroEditor],
  ["about", "About", AboutEditor],
  ["projects", "Projects", ProjectsEditor],
  ["skills", "Skills", SkillsEditor],
  ["experience", "Experience", ExperienceEditor],
  ["education", "Education", EducationEditor],
  ["contact", "Contact", ContactEditor],
] as const;

type Props = { initial: SiteContent; rev: number; published: SiteContent; icons: readonly IconKey[] };

export function Editor({ initial, rev: initialRev, published: initialPublished, icons }: Props) {
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [published, setPublished] = useState(initialPublished);
  const [rev, setRev] = useState(initialRev);
  const [section, setSection] = useState<(typeof SECTIONS)[number][0]>("hero");
  const [status, setStatus] = useState("");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [pending, start] = useTransition();
  const dirty = draft !== saved;

  const edit: Edit = (fn) =>
    setDraft((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = () =>
    start(async () => {
      const r = await saveDraft(draft, rev);
      setIssues(r.ok ? [] : (r.issues ?? []));
      setStatus(r.ok ? "Draft saved." : r.error);
      if (r.ok) {
        setRev(r.data.rev);
        setSaved(draft);
      }
    });

  const doPublish = async (note: string) => {
    const r = await publish(note);
    setIssues(r.ok ? [] : (r.issues ?? []));
    setStatus(r.ok ? "Published. The site updates within seconds." : r.error);
    if (r.ok) setPublished(saved);
  };

  const Current = SECTIONS.find(([k]) => k === section)![2];
  return (
    <div className="space-y-6">
      <div className="sticky top-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-b border-separator bg-background/90 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
        <p aria-live="polite" className="mr-auto text-sm text-muted">{status || (dirty ? "Unsaved changes" : "All changes saved")}</p>
        <Button variant="secondary" isDisabled={!dirty || pending} onPress={save}>Save draft</Button>
        <a href="/admin/preview?locale=en" target="_blank" rel="noopener" className="text-sm underline">Preview</a>
        <PublishDialog draft={saved} published={published} onPublish={doPublish} disabled={dirty || pending} />
      </div>
      {issues.length > 0 && (
        <ul role="alert" className="space-y-1 rounded-xl border border-danger p-4 text-sm">
          {issues.map((i, n) => <li key={n}><span className="font-mono text-xs">{i.path || "content"}</span>: {i.message}</li>)}
        </ul>
      )}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Sections">
        {SECTIONS.map(([k, label]) => (
          <Button key={k} size="sm" variant={k === section ? "primary" : "tertiary"} role="tab" aria-selected={k === section} onPress={() => setSection(k)}>{label}</Button>
        ))}
      </div>
      <Current c={draft} edit={edit} icons={icons} />
    </div>
  );
}
```

Publish is disabled while there are unsaved edits, so what is reviewed in the dialog is exactly what the server publishes.

- [ ] **Step 4: Write `src/app/admin/(app)/page.tsx`**

```tsx
import { ICON_KEYS } from "@/content/icon-keys";
import { seed } from "@/content/seed";
import { requireAdmin } from "@/lib/admin/require-admin";
import { getContentStore } from "@/lib/content/runtime";
import { draftContent } from "@/lib/content/schema";
import { Editor } from "./editor/editor";

export const dynamic = "force-dynamic";

export default async function ContentPage() {
  await requireAdmin();
  const store = await getContentStore();
  if (!store) return <p>Content storage is not configured (MONGODB_URI).</p>;
  const published = (await store.latest()) ?? seed;
  let draft = await store.getDraft();
  if (!draft || !draftContent.safeParse(draft.data).success) {
    // first visit (or a draft from an older schema): start from what is live
    const r = await store.saveDraft(published, draft?.rev ?? 0);
    draft = { data: published, rev: r.ok ? r.rev : (draft?.rev ?? 0) };
  }
  return <Editor initial={draft.data} rev={draft.rev} published={published} icons={ICON_KEYS} />;
}
```

- [ ] **Step 5: Verify manually** (`next dev`, no `MONGODB_URI` → memory store): sign-in needs real OAuth values; until the owner adds them, temporarily verify the editor by rendering with `AUTH_*` set. Edit a hero string, Save, Publish, open `/en` → change visible. Add a custom link field with `javascript:x` → Save shows the issue.
- [ ] **Step 6: Commit** `feat(admin): content editor with custom fields and publish dialog`

### Task 16: Versions + preview

**Files:** Create `src/app/admin/(app)/versions/page.tsx`, `src/app/admin/(app)/versions/rollback-button.tsx`, `src/app/admin/preview/route.ts`, `src/app/admin/preview/exit/route.ts`.

- [ ] **Step 1: Write `versions/page.tsx`**

```tsx
import { requireAdmin } from "@/lib/admin/require-admin";
import { getContentStore } from "@/lib/content/runtime";
import { RollbackButton } from "./rollback-button";

export const dynamic = "force-dynamic";

export default async function Versions() {
  await requireAdmin();
  const list = (await (await getContentStore())?.versions()) ?? [];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Published versions</h1>
      {list.length === 0 && <p className="text-muted">Nothing published yet. The site shows the built-in content.</p>}
      <ol className="space-y-2">
        {list.map((v, i) => (
          <li key={v.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-separator p-3 text-sm">
            <time dateTime={v.publishedAt.toISOString()}>{v.publishedAt.toLocaleString("en-GB", { timeZone: "Asia/Tokyo" })} JST</time>
            <span className="text-muted">{v.note || "—"}</span>
            <span className="ml-auto">{i === 0 ? <span className="text-success">Live</span> : <RollbackButton id={v.id} />}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
```

- [ ] **Step 2: Write `rollback-button.tsx`**

```tsx
"use client";

import { AlertDialog, Button } from "@heroui/react";
import { useRouter } from "next/navigation";
import { rollback } from "../../actions";

export function RollbackButton({ id }: { id: string }) {
  const router = useRouter();
  return (
    <AlertDialog>
      <Button size="sm" variant="secondary">Roll back</Button>
      <AlertDialog.Backdrop>
        <AlertDialog.Container>
          <AlertDialog.Dialog className="sm:max-w-[420px]">
            <AlertDialog.Header><AlertDialog.Heading>Make this version live?</AlertDialog.Heading></AlertDialog.Header>
            <AlertDialog.Body><p>It replaces the current draft and publishes immediately. The current live version stays in history.</p></AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="tertiary">Cancel</Button>
              <Button slot="close" onPress={async () => { const r = await rollback(id); if (!r.ok) alert(r.error); router.refresh(); }}>Roll back</Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}
```

- [ ] **Step 3: Write `src/app/admin/preview/route.ts`**

```ts
import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { isAdmin } from "@/lib/admin/require-admin";

export async function GET(request: Request) {
  if (!(await isAdmin())) return new Response("Forbidden", { status: 403 });
  const locale = new URL(request.url).searchParams.get("locale") ?? "en";
  (await draftMode()).enable();
  redirect(`/${isLocale(locale) ? locale : "en"}`);
}
```

- [ ] **Step 4: Write `src/app/admin/preview/exit/route.ts`**

```ts
import { draftMode } from "next/headers";
import { redirect } from "next/navigation";

export async function GET() {
  (await draftMode()).disable();
  redirect("/admin");
}
```

Note: these routes live under `/admin` but outside `(app)`, so the layout gate does not run; `preview/route.ts` checks `isAdmin()` itself. Exit needs no auth (it only clears a cookie).

- [ ] **Step 5: Verify** save a draft change, click Preview → `/en` shows the draft; open `/en` in a private window → shows the live version. **Commit** `feat(admin): versions, rollback and draft preview`

### Task 17: Inbox

**Files:** Create `src/lib/inbox.ts`, `src/lib/inbox.test.ts`, `src/app/admin/(app)/inbox/page.tsx`, `src/app/admin/(app)/inbox/actions.ts`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import { cutoff, RETENTION } from "./inbox";

describe("retention cutoff", () => {
  it("subtracts whole days", () => expect(cutoff(180, new Date("2026-11-13T00:00:00Z")).toISOString()).toBe("2026-05-17T00:00:00.000Z"));
  it("clamps to the allowed range", () => {
    expect(() => cutoff(RETENTION.min - 1, new Date())).toThrow();
    expect(() => cutoff(RETENTION.max + 1, new Date())).toThrow();
    expect(() => cutoff(1.5, new Date())).toThrow();
  });
});
```

- [ ] **Step 2: Run** → FAIL. **Step 3: Write `src/lib/inbox.ts`**

```ts
import { ObjectId, type Db } from "mongodb";
import type { MessageDoc } from "./contact";

export const RETENTION = { min: 7, max: 3650, default: 180 } as const;

export function cutoff(days: number, now: Date): Date {
  if (!Number.isInteger(days) || days < RETENTION.min || days > RETENTION.max) throw new Error("retention out of range");
  return new Date(now.getTime() - days * 86_400_000);
}

const messages = (db: Db) => db.collection<MessageDoc>("messages");
const oid = (id: string) => (/^[0-9a-f]{24}$/.test(id) ? new ObjectId(id) : null);

/** Newest first; ipHash is never sent to the page. */
export async function listMessages(db: Db, limit = 200) {
  const docs = await messages(db).find({}, { projection: { ipHash: 0 } }).sort({ createdAt: -1 }).limit(limit).toArray();
  return docs.map((d) => ({ id: d._id.toHexString(), name: d.name, email: d.email, message: d.message, locale: d.locale, createdAt: d.createdAt, read: d.read }));
}

export async function setRead(db: Db, id: string, read: boolean) {
  const _id = oid(id);
  if (_id) await messages(db).updateOne({ _id }, { $set: { read } });
}

export async function deleteMessage(db: Db, id: string) {
  const _id = oid(id);
  if (_id) await messages(db).deleteOne({ _id });
}

export async function purgeOlderThan(db: Db, days: number, now = new Date()) {
  return (await messages(db).deleteMany({ createdAt: { $lt: cutoff(days, now) } })).deletedCount;
}
```

- [ ] **Step 4: Write `inbox/actions.ts`**

```ts
"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin/require-admin";
import { deleteMessage, purgeOlderThan, setRead } from "@/lib/inbox";
import { getDb } from "@/lib/mongo";

async function db() {
  const d = getDb();
  if (!d) throw new Error("MongoDB is not configured");
  return d;
}

export async function toggleRead(id: string, read: boolean) {
  await requireAdmin();
  await setRead(await db(), String(id), read === true);
  revalidatePath("/admin/inbox");
}

export async function removeMessage(id: string) {
  await requireAdmin();
  await deleteMessage(await db(), String(id));
  revalidatePath("/admin/inbox");
}

export async function purge(form: FormData) {
  await requireAdmin();
  await purgeOlderThan(await db(), Number(form.get("days")));
  revalidatePath("/admin/inbox");
}
```

- [ ] **Step 5: Write `inbox/page.tsx`**

```tsx
import { Button, Input, Label, TextField } from "@heroui/react";
import { requireAdmin } from "@/lib/admin/require-admin";
import { RETENTION, listMessages } from "@/lib/inbox";
import { getDb } from "@/lib/mongo";
import { purge, removeMessage, toggleRead } from "./actions";

export const dynamic = "force-dynamic";

export default async function Inbox() {
  await requireAdmin();
  const db = getDb();
  if (!db) return <p>Messages need MongoDB (MONGODB_URI).</p>;
  const list = await listMessages(await db);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Inbox</h1>
      <form action={purge} className="flex flex-wrap items-end gap-3">
        <TextField name="days" type="number" defaultValue={String(RETENTION.default)}>
          <Label>Delete messages older than (days)</Label>
          <Input min={RETENTION.min} max={RETENTION.max} />
        </TextField>
        <Button type="submit" variant="danger">Delete old messages</Button>
      </form>
      {list.length === 0 && <p className="text-muted">No messages.</p>}
      <ul className="space-y-3">
        {list.map((m) => (
          <li key={m.id} className={`rounded-xl border p-4 ${m.read ? "border-separator" : "border-accent"}`}>
            <div className="flex flex-wrap items-baseline gap-x-3 text-sm">
              <strong>{m.name}</strong>
              <a href={`mailto:${m.email}`} className="underline">{m.email}</a>
              <time className="ml-auto text-muted">{m.createdAt.toLocaleString("en-GB", { timeZone: "Asia/Tokyo" })} JST · {m.locale}</time>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm">{m.message}</p>
            <div className="mt-3 flex gap-2">
              <form action={toggleRead.bind(null, m.id, !m.read)}><Button size="sm" type="submit" variant="tertiary">{m.read ? "Mark unread" : "Mark read"}</Button></form>
              <form action={removeMessage.bind(null, m.id)}><Button size="sm" type="submit" variant="danger">Delete</Button></form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

Single-message delete is one click (low stakes, own inbox); the bulk purge is the destructive one and sits behind an explicit days field.

- [ ] **Step 6: Run** `npm test` → PASS. **Commit** `feat(admin): contact inbox with retention purge`

---

## Milestone 4 — Tracked repositories

### Task 18: GitHub lookup and stats

**Files:** Create `src/lib/repos/github.ts`, `src/lib/repos/github.test.ts`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it, vi } from "vitest";
import { lookupRepo, repoStats } from "./github";

const OWNER_ID = "1001";
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const opts = (f: typeof fetch) => ({ token: "t", ownerId: OWNER_ID, f });

describe("lookupRepo", () => {
  it("rejects bad names without calling GitHub", async () => {
    const f = vi.fn();
    for (const n of ["", "..", "a/b", "x".repeat(101), "a b"]) expect((await lookupRepo(n, opts(f as never))).ok).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });
  it("accepts a repo owned by the configured id", async () => {
    const f = vi.fn(async () => json(200, { id: 7, name: "dotme", private: true, owner: { id: 1001 } }));
    expect(await lookupRepo("dotme", opts(f as never))).toEqual({ ok: true, repo: { id: 7, name: "dotme", private: true } });
    expect(String(f.mock.calls[0][0])).toBe("https://api.github.com/repos/Developer2925/dotme");
  });
  it("rejects another owner, 404 and errors", async () => {
    expect(await lookupRepo("x", opts((async () => json(200, { id: 1, name: "x", owner: { id: 2 } })) as never))).toEqual({ ok: false, error: "wrong-owner" });
    expect(await lookupRepo("x", opts((async () => json(404, {})) as never))).toEqual({ ok: false, error: "not-found" });
    expect(await lookupRepo("x", opts((async () => json(500, {})) as never))).toEqual({ ok: false, error: "github-error" });
  });
});

describe("repoStats", () => {
  const route = (map: Record<string, Response>) => vi.fn(async (u: string) => map[new URL(u).pathname] ?? json(404, {}));
  it("sums weekly commits and picks top 3 languages", async () => {
    const f = route({
      "/repositories/7": json(200, { id: 7, name: "dotme", private: false, pushed_at: "2026-11-12T00:00:00Z", owner: { id: 1001 } }),
      "/repositories/7/stats/commit_activity": json(200, [{ total: 3 }, { total: 4 }]),
      "/repositories/7/languages": json(200, { TypeScript: 900, CSS: 50, JavaScript: 100, Shell: 1 }),
    });
    expect(await repoStats(7, opts(f as never))).toEqual({ id: 7, name: "dotme", private: false, pushedAt: "2026-11-12T00:00:00Z", commitsYear: 7, languages: ["TypeScript", "JavaScript", "CSS"] });
  });
  it("returns null commits while GitHub computes stats (202)", async () => {
    const f = route({
      "/repositories/7": json(200, { id: 7, name: "r", owner: { id: 1001 } }),
      "/repositories/7/stats/commit_activity": new Response(null, { status: 202 }),
      "/repositories/7/languages": json(200, {}),
    });
    expect((await repoStats(7, opts(f as never)))?.commitsYear).toBeNull();
  });
  it("drops a repo transferred to another owner", async () => {
    const f = route({ "/repositories/7": json(200, { id: 7, name: "r", owner: { id: 5 } }) });
    expect(await repoStats(7, opts(f as never))).toBeNull();
  });
});
```

- [ ] **Step 2: Run** → FAIL. **Step 3: Write `src/lib/repos/github.ts`**

```ts
export const OWNER = "Developer2925";
const NAME = /^[A-Za-z0-9._-]{1,100}$/;

type Opts = { token: string; ownerId: string; f?: typeof fetch };
export type RepoRef = { id: number; name: string; private: boolean };
export type RepoStats = RepoRef & { pushedAt: string | null; commitsYear: number | null; languages: string[] };

const call = (path: string, { token, f = fetch }: Opts) =>
  f(`https://api.github.com${path}`, {
    cache: "no-store", // callers cache the combined result
    headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", Authorization: `Bearer ${token}`, "User-Agent": "portfolio-site" },
    signal: AbortSignal.timeout(8_000),
  });

const ownedBy = (j: { owner?: { id?: unknown } } | null, ownerId: string) => String(j?.owner?.id) === ownerId;

/** Accepts only repositories owned by the configured Developer2925 id. */
export async function lookupRepo(name: string, opts: Opts): Promise<{ ok: true; repo: RepoRef } | { ok: false; error: "invalid-name" | "not-found" | "wrong-owner" | "github-error" }> {
  if (!NAME.test(name) || name === "." || name === "..") return { ok: false, error: "invalid-name" };
  const res = await call(`/repos/${OWNER}/${name}`, opts).catch(() => null);
  if (!res) return { ok: false, error: "github-error" };
  if (res.status === 404) return { ok: false, error: "not-found" };
  if (!res.ok) return { ok: false, error: "github-error" };
  const j = await res.json();
  if (!ownedBy(j, opts.ownerId)) return { ok: false, error: "wrong-owner" };
  return { ok: true, repo: { id: Number(j.id), name: String(j.name), private: j.private === true } };
}

/** By numeric id, so renames keep working; a transferred repo returns null. */
export async function repoStats(id: number, opts: Opts): Promise<RepoStats | null> {
  const res = await call(`/repositories/${id}`, opts).catch(() => null);
  if (!res?.ok) return null;
  const j = await res.json();
  if (!ownedBy(j, opts.ownerId)) return null;
  const [act, langs] = await Promise.all([call(`/repositories/${id}/stats/commit_activity`, opts).catch(() => null), call(`/repositories/${id}/languages`, opts).catch(() => null)]);
  const weeks = act?.status === 200 ? await act.json() : null; // 202 = GitHub still computing
  const commitsYear = Array.isArray(weeks) ? weeks.reduce((n: number, w: { total?: unknown }) => n + (Number(w?.total) || 0), 0) : null;
  const l: Record<string, unknown> = langs?.ok ? await langs.json() : {};
  const languages = Object.entries(l)
    .filter((e): e is [string, number] => typeof e[1] === "number")
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k]) => k);
  return { id, name: String(j.name), private: j.private === true, pushedAt: typeof j.pushed_at === "string" ? j.pushed_at : null, commitsYear, languages };
}
```

- [ ] **Step 4: Run** → PASS. **Commit** `feat(repos): GitHub owner check and stats`

### Task 19: Repo store, actions, admin page

**Files:** Create `src/lib/repos/store.ts`, `src/lib/repos/store.test.ts`, `src/app/admin/(app)/repos/{page.tsx,actions.ts,repo-row.tsx,add-repo-form.tsx}`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import { createMemoryRepoStore } from "./store";

describe("repo store", () => {
  it("adds once, toggles name visibility, removes", async () => {
    const s = createMemoryRepoStore();
    await s.add({ id: 7, name: "dotme", private: true });
    await s.add({ id: 7, name: "dotme", private: true });
    expect(await s.list()).toMatchObject([{ id: 7, name: "dotme", private: true, showName: false }]);
    await s.setShowName(7, true);
    expect((await s.list())[0].showName).toBe(true);
    await s.remove(7);
    expect(await s.list()).toEqual([]);
  });
});
```

- [ ] **Step 2: Run** → FAIL. **Step 3: Write `src/lib/repos/store.ts`**

```ts
import type { Db } from "mongodb";
import { getDb } from "@/lib/mongo";
import type { RepoRef } from "./github";

export type TrackedRepo = RepoRef & { showName: boolean; addedAt: Date };

export interface RepoStore {
  list(): Promise<TrackedRepo[]>;
  /** Idempotent. Private repos start with the name hidden. */
  add(repo: RepoRef): Promise<void>;
  setShowName(id: number, show: boolean): Promise<void>;
  remove(id: number): Promise<void>;
}

export const MAX_TRACKED = 12;

export function createMemoryRepoStore(): RepoStore {
  let repos: TrackedRepo[] = [];
  return {
    async list() {
      return repos.map((r) => ({ ...r }));
    },
    async add(r) {
      if (!repos.some((x) => x.id === r.id)) repos.push({ ...r, showName: !r.private, addedAt: new Date() });
    },
    async setShowName(id, show) {
      repos = repos.map((r) => (r.id === id ? { ...r, showName: show } : r));
    },
    async remove(id) {
      repos = repos.filter((r) => r.id !== id);
    },
  };
}

type Doc = { _id: number; name: string; private: boolean; showName: boolean; addedAt: Date };

export function createMongoRepoStore(db: Db): RepoStore {
  const c = db.collection<Doc>("tracked_repos");
  return {
    async list() {
      return (await c.find().sort({ addedAt: 1 }).toArray()).map((d) => ({ id: d._id, name: d.name, private: d.private, showName: d.showName, addedAt: d.addedAt }));
    },
    async add(r) {
      await c.updateOne({ _id: r.id }, { $setOnInsert: { name: r.name, private: r.private, showName: !r.private, addedAt: new Date() } }, { upsert: true });
    },
    async setShowName(id, show) {
      await c.updateOne({ _id: id }, { $set: { showName: show } });
    },
    async remove(id) {
      await c.deleteOne({ _id: id });
    },
  };
}

const g = globalThis as { __repoMemory?: RepoStore };

export async function getRepoStore(): Promise<RepoStore | null> {
  const db = getDb();
  if (db) return createMongoRepoStore(await db);
  if (process.env.NODE_ENV === "development") return (g.__repoMemory ??= createMemoryRepoStore());
  return null;
}
```

- [ ] **Step 4: Write `repos/actions.ts`**

```ts
"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin/require-admin";
import { lookupRepo } from "@/lib/repos/github";
import { REPOS_TAG } from "@/lib/repos/get-tracked";
import { MAX_TRACKED, getRepoStore } from "@/lib/repos/store";

const MESSAGES = {
  "invalid-name": "Use the repository name only, e.g. dotme.",
  "not-found": "No such repository on Developer2925 (or the token can't see it).",
  "wrong-owner": "That repository isn't owned by Developer2925.",
  "github-error": "GitHub didn't answer. Try again.",
} as const;

async function deps() {
  const store = await getRepoStore();
  const token = process.env.GITHUB_TOKEN;
  const ownerId = process.env.ADMIN_GITHUB_ID;
  if (!store || !token || !ownerId) throw new Error("Repositories need MONGODB_URI, GITHUB_TOKEN and ADMIN_GITHUB_ID");
  return { store, token, ownerId };
}

const done = () => {
  revalidateTag(REPOS_TAG);
  revalidatePath("/admin/repos");
};

export async function addRepo(_: string | null, form: FormData): Promise<string | null> {
  await requireAdmin();
  const { store, token, ownerId } = await deps();
  if ((await store.list()).length >= MAX_TRACKED) return `Up to ${MAX_TRACKED} repositories.`;
  const r = await lookupRepo(String(form.get("name") ?? "").trim(), { token, ownerId });
  if (!r.ok) return MESSAGES[r.error];
  await store.add(r.repo);
  done();
  return null;
}

export async function setShowName(id: number, show: boolean) {
  await requireAdmin();
  if (!Number.isSafeInteger(id)) return;
  await (await deps()).store.setShowName(id, show === true);
  done();
}

export async function removeRepo(id: number) {
  await requireAdmin();
  if (!Number.isSafeInteger(id)) return;
  await (await deps()).store.remove(id);
  done();
}
```

- [ ] **Step 5: Write `repos/repo-row.tsx` and `repos/page.tsx`**

```tsx
// repo-row.tsx
"use client";

import { Button, Switch } from "@heroui/react";
import { removeRepo, setShowName } from "./actions";

export function RepoRow({ id, name, isPrivate, showName }: { id: number; name: string; isPrivate: boolean; showName: boolean }) {
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-xl border border-separator p-3">
      <span className="font-mono text-sm">{name}</span>
      {isPrivate && <span className="text-xs text-muted">private</span>}
      {isPrivate && (
        <Switch isSelected={showName} onChange={(v) => setShowName(id, v)} className="ml-auto">
          <Switch.Content>
            <Switch.Control><Switch.Thumb /></Switch.Control>
            Show name on site
          </Switch.Content>
        </Switch>
      )}
      <Button size="sm" variant="danger" className={isPrivate ? "" : "ml-auto"} onPress={() => removeRepo(id)}>Stop tracking</Button>
    </li>
  );
}
```

```tsx
// page.tsx
import { requireAdmin } from "@/lib/admin/require-admin";
import { getRepoStore } from "@/lib/repos/store";
import { AddRepoForm } from "./add-repo-form";
import { RepoRow } from "./repo-row";

export const dynamic = "force-dynamic";

export default async function Repos() {
  await requireAdmin();
  const store = await getRepoStore();
  const list = (await store?.list()) ?? [];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Tracked repositories</h1>
      <p className="text-sm text-muted">Only repositories owned by Developer2925. Stats refresh hourly.</p>
      <AddRepoForm />
      <ul className="space-y-2">
        {list.map((r) => <RepoRow key={r.id} id={r.id} name={r.name} isPrivate={r.private} showName={r.showName} />)}
      </ul>
    </div>
  );
}
```

```tsx
// add-repo-form.tsx
"use client";

import { Button, Input, Label, TextField } from "@heroui/react";
import { useActionState } from "react";
import { addRepo } from "./actions";

export function AddRepoForm() {
  const [error, action, pending] = useActionState(addRepo, null);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <TextField name="name" isRequired maxLength={100}>
        <Label>Repository (Developer2925/…)</Label>
        <Input placeholder="dotme" />
      </TextField>
      <Button type="submit" isDisabled={pending}>Track</Button>
      {error && <p role="alert" className="w-full text-sm text-danger">{error}</p>}
    </form>
  );
}
```

- [ ] **Step 6: Run** `npm test` → PASS. **Commit** `feat(admin): tracked repositories`

### Task 20: Public repo cards

**Files:** Create `src/lib/repos/get-tracked.ts`, `src/components/sections/tracked-repos.tsx`. Modify `src/i18n/dictionaries/{en,ja}.ts`, `src/app/[locale]/page.tsx`.

- [ ] **Step 1: Write `src/lib/repos/get-tracked.ts`**

```ts
import { unstable_cache } from "next/cache";
import { repoStats } from "./github";
import { getRepoStore } from "./store";

export const REPOS_TAG = "repos";
export type PublicRepo = { id: number; name: string | null; commitsYear: number | null; pushedAt: string | null; languages: string[] };

/** Hourly. Never throws; GitHub or DB failures hide the cards. */
export const getTrackedRepos = unstable_cache(
  async (): Promise<PublicRepo[]> => {
    try {
      const token = process.env.GITHUB_TOKEN;
      const ownerId = process.env.ADMIN_GITHUB_ID;
      const store = await getRepoStore();
      if (!token || !ownerId || !store) return [];
      const tracked = await store.list();
      const stats = await Promise.all(tracked.map((t) => repoStats(t.id, { token, ownerId })));
      return tracked.flatMap((t, i) => {
        const s = stats[i];
        return s ? [{ id: t.id, name: !s.private || t.showName ? s.name : null, commitsYear: s.commitsYear, pushedAt: s.pushedAt, languages: s.languages }] : [];
      });
    } catch (e) {
      console.error("repos: stats failed", e);
      return [];
    }
  },
  ["tracked-repos"],
  { tags: [REPOS_TAG], revalidate: 3600 },
);
```

- [ ] **Step 2: Dictionary strings** — add to `activity` in `en.ts`:

```ts
    repos: "Tracked repositories",
    commitsYear: "commits this year",
    lastPush: "Last push",
    warming: "Stats are being computed",
    privateRepo: "Private repository",
```

and in `ja.ts`:

```ts
    repos: "追跡中のリポジトリ",
    commitsYear: "件のコミット（過去1年）",
    lastPush: "最終プッシュ",
    warming: "統計を計算中",
    privateRepo: "非公開リポジトリ",
```

- [ ] **Step 3: Write `src/components/sections/tracked-repos.tsx`**

```tsx
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { PublicRepo } from "@/lib/repos/get-tracked";

export function TrackedRepos({ repos, locale, t }: { repos: PublicRepo[]; locale: string; t: Dictionary["activity"] }) {
  if (!repos.length) return null;
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "Asia/Tokyo" });
  return (
    <section aria-labelledby="repos-title" className="mx-auto mt-10 max-w-7xl px-6 md:px-12">
      <h3 id="repos-title" className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">{t.repos}</h3>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {repos.map((r) => (
          <li key={r.id} className="rounded-2xl border border-foreground/15 p-4">
            <p className="font-mono text-sm">{r.name ?? t.privateRepo}</p>
            <p className="mt-3 text-2xl font-serif">
              {r.commitsYear ?? "—"} <span className="text-sm text-muted-foreground">{r.commitsYear === null ? t.warming : t.commitsYear}</span>
            </p>
            {r.pushedAt && <p className="mt-2 text-xs text-muted-foreground">{t.lastPush}: {date.format(new Date(r.pushedAt))}</p>}
            {r.languages.length > 0 && <p className="mt-2 text-xs text-muted-foreground">{r.languages.join(" · ")}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
```

- [ ] **Step 4: `page.tsx`** — `const repos = await getTrackedRepos();` and inside `<Skills>` children after `Activity`: `<TrackedRepos repos={repos} locale={locale} t={t.activity} />`. Wrap both children in a fragment.
- [ ] **Step 5: Run** `npm test && npx tsc --noEmit` → pass. Track `dotme` in the admin, open `/en#skills` → card shows. **Commit** `feat: tracked repository cards under GitHub activity`

---

## Milestone 5 — Finish

### Task 21: Env, docs, integration, audit

**Files:** Modify `.env.example`, `docs/decisions.md`, `src/content/content.test.ts` (none if passing).

- [ ] **Step 1: Append to `.env.example`**

```bash
# --- Portfolio manager (/admin) ---
# Generate: npx auth secret   (or openssl rand -base64 32)
AUTH_SECRET=
# Google OAuth client. Redirect URI: <SITE_URL>/api/auth/callback/google
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
# GitHub OAuth app. Callback URL: <SITE_URL>/api/auth/callback/github
AUTH_GITHUB_ID=
AUTH_GITHUB_SECRET=
# Who may sign in (nobody else gets a session)
ADMIN_GOOGLE_EMAIL=
# Numeric id of Developer2925: https://api.github.com/users/Developer2925 → "id"
ADMIN_GITHUB_ID=
# Fine-grained token, resource owner Developer2925, read-only Metadata + Contents
GITHUB_TOKEN=
```

- [ ] **Step 2: Integration run** (owner's throwaway db, never `portfolio`): `MONGODB_TEST_URI=<uri> npx vitest run src/lib/content/store.test.ts src/lib/contact-mongo.test.ts` → mongo legs PASS and the temp database is dropped.
- [ ] **Step 3: Full checks** stop dev, `rm -rf .next`, then `npm test && npx tsc --noEmit && npm run lint && npm run build`. Lighthouse mobile `/en`: perf ≥ 90, a11y/BP/SEO 100 (no regression).
- [ ] **Step 4: Manual sign-in matrix** (owner supplies OAuth values in `.env`): Google owner → editor; GitHub Developer2925 → editor; any other Google/GitHub account → `/admin/login?error=AccessDenied` with no session cookie set; signed-out POST to a server action → error, no write.
- [ ] **Step 5: Security audit** — run the `security-audit` skill inline in full mode on the phase diff (`git diff 4ea881a..HEAD`) and surfaces: auth callbacks, `requireAdmin` coverage (grep every `"use server"` file and every admin route handler), schema link schemes, `Details` rendering, GitHub fetch, CSP/headers, `npm audit`. Each finding: failing test → fix → entry in `docs/decisions.md`. No push with an open High.
- [ ] **Step 6: Decision log** — add a "Phase 8" table to `docs/decisions.md`: the deviations listed at the top of this plan, pinned versions (`next-auth@5.0.0-beta.32` is a beta tag; review on each upgrade), audit results.
- [ ] **Step 7: Commit** `feat: phase 8 portfolio manager` (then push only after the owner says so).

---

## Self-review notes

- Spec §2–§11 coverage: decisions (Tasks 3–4, 9–10), architecture (12–17), auth (9–11), model + evidence rule (3–4), public read + fallback + case-study dynamic params (7–8), editor (14–16), repos (18–20), security (11, 13, 21), env (21), tests (each task + 21). Out-of-scope items not built.
- Type names used across tasks: `SiteContent`, `CustomField`, `Localized` (schema.ts); `ResolvedField`, `pick`, `resolve*` (resolve.ts); `ContentStore`, `KEEP_VERSIONS` (store.ts); `CONTENT_TAG`, `getContent`, `usable` (get-content.ts); `requireAdmin`, `isAdmin` (require-admin.ts); `REPOS_TAG`, `getTrackedRepos`, `PublicRepo` (get-tracked.ts); `getRepoStore`, `MAX_TRACKED` (repos/store.ts).
- Known limit: `next-auth` v5 is published under the `beta` tag (5.0.0-beta.32, 2026-07-20). Pinned exact; the allowlist and `requireAdmin` do not depend on beta-only APIs beyond `auth()`, `signIn`, `signOut`, `handlers`.
