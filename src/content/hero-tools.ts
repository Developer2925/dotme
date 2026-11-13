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
