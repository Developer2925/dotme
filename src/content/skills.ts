import claude from "thesvg/claude";
import cloudinary from "thesvg/cloudinary";
import docker from "thesvg/docker";
import expo from "thesvg/expo";
import express from "thesvg/expressdotjs";
import fastify from "thesvg/fastify";
import figma from "thesvg/figma";
import github from "thesvg/github";
import googleCloud from "thesvg/googlecloud";
import javascript from "thesvg/javascript";
import mcp from "thesvg/model-context-protocol";
import mongodb from "thesvg/mongodb";
import motion from "thesvg/motion";
import mysql from "thesvg/mysql";
import node from "thesvg/nodedotjs";
import postman from "thesvg/postman";
import react from "thesvg/react";
import redis from "thesvg/redis";
import tailwind from "thesvg/tailwindcss";
import typescript from "thesvg/typescript";
import axios from "thesvg/axios";
import heroui from "thesvg/heroui";
import maplibre from "thesvg/maplibre";
import socketio from "thesvg/socketdotio";
import vite from "thesvg/vite";
import zod from "thesvg/zod";
import { iconMask } from "@/lib/icon-mask";
import { projects } from "./projects";
import type { Localized } from "./types";

type Icon = Parameters<typeof iconMask>[0];

/** level: self-assessed 0–100 — edit freely. match: project stack names that count as this skill. */
type Def = [label: string, icon: Icon | null, level: number, match?: string[]];
export type Skill = { label: string; mask: string | null; level: number; projects: number; match: string[] };
export type SkillGroup = { title: Localized; skills: Skill[] };

const NOT_TECH = new Set(["Design system", "Static analysis", "Load-tested"]);

/**
 * Evidence outside the project stacks. A skill may only be listed if one of its `match` names is in a
 * project stack or here (enforced by content.test.ts). No guessed skills.
 */
export const EVIDENCE: Record<string, string> = {
  JavaScript: "LinkedIn headline",
  "Google Cloud": "LinkedIn skills (GCP)",
  Postman: "LinkedIn skills",
  "Claude & Claude Code": "Anthropic courses on LinkedIn; daily tooling",
  "Git & GitHub": "github.com/Developer2925, it-initiative-lang",
  Figma: "designs the さくら会 enterprise UI in Figma",
};

const usedIn = (names: string[]) =>
  projects.filter((p) => p.stack.some((s) => names.includes(s))).length;

const group = (title: Localized, defs: Def[]): SkillGroup => ({
  title,
  skills: defs.map(([label, icon, level, match = [label]]) => ({
    label,
    mask: icon ? iconMask(icon) : null,
    level,
    projects: usedIn(match),
    match,
  })),
});

export const skillGroups: SkillGroup[] = [
  group({ en: "AI & Claude", ja: "AI・Claude" }, [
    ["Claude & Claude Code", claude, 85],
    ["MCP", mcp, 85, ["MCP", "MCP SDK"]],
  ]),
  group({ en: "Frontend", ja: "フロントエンド" }, [
    ["React", react, 85],
    ["TypeScript", typescript, 80],
    ["JavaScript", javascript, 85],
    ["Tailwind CSS", tailwind, 85],
    ["Framer Motion", motion, 70],
    ["HeroUI", heroui, 75],
    ["Expo / React Native", expo, 55, ["Expo"]],
    ["Vite", vite, 75],
    ["MapLibre GL", maplibre, 55],
  ]),
  group({ en: "Backend & data", ja: "バックエンド・データ" }, [
    ["Node.js", node, 80],
    ["Express", express, 80],
    ["Fastify", fastify, 60],
    ["Socket.io", socketio, 55],
    ["MySQL", mysql, 75],
    ["MongoDB", mongodb, 70],
    ["Redis", redis, 50],
    ["Zod", zod, 70],
  ]),
  group({ en: "Cloud & tools", ja: "クラウド・ツール" }, [
    ["Google Cloud / Cloud Run", googleCloud, 60, ["Cloud Run", "Google Cloud"]],
    ["Docker", docker, 55],
    ["Git & GitHub", github, 80],
    ["Postman", postman, 70],
    ["Axios", axios, 75],
    ["Cloudinary", cloudinary, 55],
    ["Univer Sheets", null, 50],
    ["Figma", figma, 55],
  ]),
];

/** Every technology named in a project's stack, for the completeness test. */
export const projectTech = [...new Set(projects.flatMap((p) => p.stack))].filter((s) => !NOT_TECH.has(s));
export const isCovered = (tech: string) => skillGroups.some((g) => g.skills.some((s) => s.match.includes(tech)));
