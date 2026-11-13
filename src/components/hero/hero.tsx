import claudeCode from "thesvg/claude-code";
import figma from "thesvg/figma";
import github from "thesvg/github";
import mysql from "thesvg/mysql";
import express from "thesvg/expressdotjs";
import mcp from "thesvg/model-context-protocol";
import node from "thesvg/nodedotjs";
import react from "thesvg/react";
import typescript from "thesvg/typescript";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { Avatar, type ChipData } from "./avatar";

// the toolkit around Claude — only tools backed by projects or LinkedIn (see content/skills.ts EVIDENCE)
const TOOLS = [
  { label: "Claude Code", icon: claudeCode },
  { label: "MCP", icon: mcp },
  { label: "Figma", icon: figma },
  { label: "GitHub", icon: github },
  { label: "React", icon: react },
  { label: "TypeScript", icon: typescript },
  { label: "Node.js", icon: node },
  { label: "Express", icon: express },
  { label: "MySQL", icon: mysql },
];

// server-side: SVG strings become CSS mask data URIs, so icons take the text colour and no HTML is injected
const CHIPS: ChipData[] = TOOLS.map(({ label, icon }) => ({
  label,
  mask: `url("data:image/svg+xml,${encodeURIComponent(icon.variants.mono ?? icon.svg)}")`,
}));

export function Hero({ t }: { t: Dictionary["hero"] }) {
  return (
    <div className="mx-auto grid min-h-svh max-w-7xl items-center gap-10 px-6 pb-16 pt-28 md:grid-cols-[1.1fr_1fr] md:px-12">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-coral">{t.eyebrow}</p>
        <h1 className="mt-5 font-serif text-5xl leading-[1.05] tracking-tight md:text-7xl">{t.greeting}</h1>
        <p className="mt-6 max-w-lg text-lg text-muted-foreground">{t.role}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <a
            href="#projects"
            className="rounded-full bg-foreground px-6 py-3 text-sm text-background transition-transform duration-150 ease-out active:scale-[0.97]"
          >
            {t.ctaWork}
          </a>
          <a
            href="#contact"
            className="rounded-full border px-6 py-3 text-sm transition-[transform,border-color] duration-150 ease-out active:scale-[0.97] hover-fine:border-foreground"
          >
            {t.ctaContact}
          </a>
        </div>
      </div>
      <div className="flex justify-center">
        <Avatar alt={t.avatarAlt} chips={CHIPS} />
      </div>
    </div>
  );
}
