import type { IconKey } from "./icon-keys";
import type { Localized } from "./types";

/** level: self-assessed 0–100. match: project stack names that count as this skill (default [label]). */
export type SkillDef = [label: string, icon: IconKey | null, level: number, match?: string[]];
export type SkillGroupDef = { title: Localized; skills: SkillDef[] };

/** Stack entries that are practices, not technologies (excluded from the coverage test). */
export const NOT_TECH = new Set(["Design system", "Static analysis", "Load-tested"]);

/** Evidence outside project stacks. A skill is listed only if one of its names is in a stack or here. */
export const EVIDENCE: Record<string, string> = {
  JavaScript: "LinkedIn headline",
  "Google Cloud": "LinkedIn skills (GCP)",
  Postman: "LinkedIn skills",
  "Claude & Claude Code": "Anthropic courses on LinkedIn; daily tooling",
  "Git & GitHub": "github.com/Developer2925, it-initiative-lang",
  Figma: "designs the さくら会 enterprise UI in Figma",
};

export const SKILL_GROUPS: SkillGroupDef[] = [
  {
    title: { en: "AI & Claude", ja: "AI・Claude" },
    skills: [
      ["Claude & Claude Code", "claude", 85],
      ["MCP", "mcp", 85, ["MCP", "MCP SDK"]],
    ],
  },
  {
    title: { en: "Frontend", ja: "フロントエンド" },
    skills: [
      ["React", "react", 85],
      ["TypeScript", "typescript", 80],
      ["JavaScript", "javascript", 85],
      ["Tailwind CSS", "tailwind", 85],
      ["Framer Motion", "motion", 70],
      ["HeroUI", "heroui", 75],
      ["Expo / React Native", "expo", 55, ["Expo"]],
      ["Vite", "vite", 75],
      ["MapLibre GL", "maplibre", 55],
    ],
  },
  {
    title: { en: "Backend & data", ja: "バックエンド・データ" },
    skills: [
      ["Node.js", "node", 80],
      ["Express", "express", 80],
      ["Fastify", "fastify", 60],
      ["Socket.io", "socketio", 55],
      ["MySQL", "mysql", 75],
      ["MongoDB", "mongodb", 70],
      ["Redis", "redis", 50],
      ["Zod", "zod", 70],
    ],
  },
  {
    title: { en: "Cloud & tools", ja: "クラウド・ツール" },
    skills: [
      ["Google Cloud / Cloud Run", "google-cloud", 60, ["Cloud Run", "Google Cloud"]],
      ["Docker", "docker", 55],
      ["Git & GitHub", "github", 80],
      ["Postman", "postman", 70],
      ["Axios", "axios", 75],
      ["Cloudinary", "cloudinary", 55],
      ["Univer Sheets", null, 50],
      ["Figma", "figma", 55],
    ],
  },
];
