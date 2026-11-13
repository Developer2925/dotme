# Portfolio site — design spec

Approved 2026-11-13. Owner: Om Dhakulkar.

## Goal

Personal portfolio showing professional work at さくら会 and personal projects, with a cursor-following avatar, a scroll pet, fluid navbar, overlapping page transitions and spatial (CSS 3D) motion. EN/JA.

## Stack

- Next.js 15 App Router, TypeScript, Tailwind CSS v4.
- Motion (`motion/react`) for all animation. No Three.js.
- `next-themes` for dark (default) / light, so no hand-written inline script.
- Contact: Next Route Handler `POST /api/contact` → MongoDB (official `mongodb` driver). Client sends with axios. No Express.
- Content in typed files under `content/` with `en` / `ja` fields. No CMS.
- i18n: `[locale]` segment (`en`, `ja`), own dictionary, middleware redirects `/` by `Accept-Language`.

## Design tokens

User palette (light `:root`, `.dark`), Inter / Playfair Display / JetBrains Mono. Single accent: coral `#F26A4B`.

## Pages

`/[locale]`: Hero → About → Projects (Professional / Personal tabs) → Skills → Experience → Contact → Footer.
`/[locale]/projects/[slug]`: case study (problem, role, stack, screenshots, outcome). No published links.

Professional: sakura-ims_v2, sakura-kai-new-erp, codegraph, sakura-mcp-builder, sakurakai-kyoten-map, smiletypeA. sakura-job-portal excluded until it has content.

## Motion

- Cursor: dot + spring ring; grows on links, "View" label on project cards; disabled on touch.
- Avatar: 9 stacked, preloaded WebP poses (`public/avatar/avatar-{c,n,ne,e,se,s,sw,w,nw}.webp`). Angle from avatar to cursor picks one of 8 directions; centre within a dead-zone radius. 160 ms cross-fade, spring CSS 3D tilt, coral glow in dark mode. Touch: slow autonomous glance loop.
- Navbar: floating pill, morphing active indicator (`layoutId`), shrinks after hero, hides on scroll down / shows on scroll up, mobile sheet.
- Page transitions: View Transitions API (overlap); instant fallback.
- Scroll: reveals, pinned horizontal professional-projects track, scroll-drawn timeline.
- Spatial: perspective tilt cards, parallax depth layers, depth shadows.
- `prefers-reduced-motion`: all motion off, centre pose only, pet hidden.

## Pet

Sprites in `public/pet/`. Walks along bottom edge with x = scroll progress, flips when scrolling up; walk frames while scrolling, sit after 600 ms still, sleep after 20 s idle, point with section bubble (once per section per visit, closable, EN/JA), happy after contact submit. Click → next section.

## Security

zod validation with length caps, honeypot, rate limit 5/hour/IP via Mongo TTL collection, store IP hash only. `MONGODB_URI` server-only. Security headers incl. CSP. Screenshots checked for patient/business data before inclusion. Security audit after every phase.

## Testing

Vitest: pose picker maths, EN/JA dictionary key parity, contact validation, route handler with mocked collection. Browser checks at desktop + phone, both themes. Target Lighthouse mobile perf ≥ 90.

## Phases

1. Scaffold, tokens, layout, navbar, i18n, theme toggle.
2. Hero avatar + cursor.
3. About, Skills, Experience + scroll effects.
4. Projects + case studies + page transitions.
5. Pet.
6. Contact API + Mongo.
7. Performance + final audit.

## Open inputs

Experience facts; Developer2925 personal repos to include; screenshots (kyoten-map, smiletypeA, mcp-builder); Figma URL for sakura-kai-new-erp; sakura-ims_v2 visuals; MongoDB URI (in `.env.local`); hosting (Vercel recommended).
