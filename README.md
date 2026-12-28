# DotMe — Portfolio

![DotMe Portfolio — Om Dhakulkar](assets/portfolio-desktop.png)

The source code for [omdhakulkar.vercel.app](https://omdhakulkar.vercel.app), the personal portfolio of **Om Dhakulkar**, a bilingual system engineer in Nagoya, Japan building DX/internal business systems and full-stack applications.

## Highlights

- **Animated portfolio experience** with GSAP, Motion, and Locomotive Scroll
- **Projects, experience, education, and skills** presented for freelance clients, employers, and professional connections in Japan
- **Contact form** backed by MongoDB, with IP-hash rate limiting
- **Portfolio manager at `/admin`** — authenticated content management using Google or GitHub sign-in, restricted to the site owner
- **GitHub integration** for tracked repository statistics
- **QR code generation**, theme support, and responsive design with HeroUI and Tailwind CSS

## Tech Stack

- **Next.js 15** + **React 19** + **TypeScript**
- **Tailwind CSS 4** + **HeroUI**
- **GSAP**, **Motion**, **Locomotive Scroll**
- **MongoDB**
- **NextAuth (Auth.js)** with Google and GitHub providers
- **Zod**, **Axios**, **Sharp**
- **Vitest** and **ESLint**

## Getting Started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Environment variables are documented in [`.env.example`](./.env.example). MongoDB is used for contact messages and portfolio content; OAuth credentials and admin identifiers are required for the `/admin` portfolio manager in production.

## Scripts

```bash
npm run dev    # start development server
npm run build  # production build
npm run start  # start production server
npm run lint   # ESLint
npm run test   # Vitest
```

## Links

- Portfolio: https://omdhakulkar.vercel.app
- GitHub: https://github.com/Developer2925
- LinkedIn: https://www.linkedin.com/in/om-dhakulkar

---

Built by [Om Dhakulkar](https://omdhakulkar.vercel.app) — Bilingual System Engineer in Nagoya, Japan.
