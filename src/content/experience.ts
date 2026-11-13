import type { Localized } from "./types";

export type Role = { company: Localized; title: Localized; period: Localized; place: Localized; points: Localized[] };

export const experience: Role[] = [
  {
    company: { en: "医療法人さくら会 (Sakura-kai Group)", ja: "医療法人さくら会" },
    title: { en: "Bilingual System Engineer", ja: "バイリンガル システムエンジニア" },
    period: { en: "Apr 2026 – Present", ja: "2026年4月 – 現在" },
    place: { en: "Nagoya · On-site", ja: "名古屋 · 出社" },
    points: [
      {
        en: "Build the group's internal systems: inventory, analytics, staff portals, maps and MCP tooling.",
        ja: "在庫・経営分析・職員ポータル・地図・MCP ツールなど、グループの社内システムを開発。",
      },
      {
        en: "Completed Anthropic's Claude with Google Vertex AI and AI Fluency courses.",
        ja: "Anthropic の「Claude with Google Vertex AI」「AI Fluency」を修了。",
      },
    ],
  },
  {
    company: { en: "森興産 株式会社", ja: "森興産 株式会社" },
    title: { en: "System Engineer (Intern)", ja: "システムエンジニア（インターン）" },
    period: { en: "Dec 2025", ja: "2025年12月" },
    place: { en: "Osaka · On-site", ja: "大阪 · 出社" },
    points: [],
  },
  {
    company: { en: "QSpiders", ja: "QSpiders" },
    title: { en: "Software Development Engineer (Apprentice)", ja: "ソフトウェア開発エンジニア（見習い）" },
    period: { en: "Jan – Mar 2024", ja: "2024年1月 – 3月" },
    place: { en: "Remote", ja: "リモート" },
    points: [{ en: "SQL and MySQL.", ja: "SQL・MySQL。" }],
  },
  {
    company: { en: "NOISTech", ja: "NOISTech" },
    title: { en: "Associate Software Engineer (Intern)", ja: "アソシエイト ソフトウェアエンジニア（インターン）" },
    period: { en: "Oct 2023 – Mar 2024", ja: "2023年10月 – 2024年3月" },
    place: { en: "Remote", ja: "リモート" },
    points: [],
  },
  {
    company: { en: "DevTown", ja: "DevTown" },
    title: { en: "Web Developer (Intern)", ja: "Web 開発（インターン）" },
    period: { en: "Sep – Nov 2023", ja: "2023年9月 – 11月" },
    place: { en: "Remote", ja: "リモート" },
    points: [{ en: "React.js and Express.js.", ja: "React.js・Express.js。" }],
  },
  {
    company: { en: "Bolt IoT", ja: "Bolt IoT" },
    title: { en: "Web Developer", ja: "Web 開発" },
    period: { en: "Jun – Aug 2023", ja: "2023年6月 – 8月" },
    place: { en: "Remote", ja: "リモート" },
    points: [],
  },
];
