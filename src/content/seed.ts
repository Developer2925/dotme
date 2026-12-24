import en from "@/i18n/dictionaries/en";
import ja from "@/i18n/dictionaries/ja";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { HERO_EXTRAS, ABOUT_LOOP, type SiteContent } from "@/lib/content/schema";
import { education } from "./education";
import { experience } from "./experience";
import { HERO_TOOLS } from "./hero-tools";
import { EMAIL, SOCIALS } from "./links";
import { projects } from "./projects";
import { EVIDENCE, SKILL_GROUPS } from "./skills";

const L = (pick: (d: Dictionary) => string) => ({ en: pick(en), ja: pick(ja) });
const sid = (prefix: string, i: number) => `${prefix}-${String(i).padStart(3, "0")}`;

/** Fallback content and the first draft: today's static content in the manager's shape. */
export const seed: SiteContent = {
  hero: {
    welcome: L((d) => d.loader.welcome),
    greeting: L((d) => d.hero.greeting),
    role: L((d) => d.hero.role),
    tools: HERO_TOOLS.map(([label, icon], i) => ({ id: sid("tool", i), label, icon })),
    ...HERO_EXTRAS(),
    custom: [],
  },
  about: {
    lead: L((d) => d.about.lead),
    body: L((d) => d.about.body),
    based: L((d) => d.about.based),
    languages: L((d) => d.about.languages),
    degree: L((d) => d.about.degree),
    focus: L((d) => d.about.focus),
    loop: ABOUT_LOOP(),
    custom: [],
  },
  projects: {
    items: projects.map((p) => ({ ...p, lines: [p.lines[0], p.lines[1]] as [string, string], stack: [...p.stack], cover: null, gallery: [], custom: [] })),
    custom: [],
  },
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
  contact: {
    email: EMAIL,
    socials: SOCIALS.map((s) => ({ id: `social-${s.id}`, label: s.label, handle: s.handle, href: s.href, icon: s.id })),
    custom: [],
  },
};
