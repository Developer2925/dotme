"use client";

import { motion } from "motion/react";
import { Details } from "@/components/details";
import type { ResolvedField } from "@/lib/content/resolve";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { Reveal } from "../reveal";
import { SectionHeading } from "../section-heading";

export type SkillGroupItem = {
  title: string;
  details?: ResolvedField[];
  skills: { label: string; mask: string | null; level: number; projects: number; details?: ResolvedField[] }[];
};

type Props = { groups: SkillGroupItem[]; title: string; kicker: string; t: Dictionary["skillsUi"]; details?: ResolvedField[]; children?: React.ReactNode };

const tierOf = (level: number, tiers: string[]) => tiers[level >= 85 ? 3 : level >= 70 ? 2 : level >= 50 ? 1 : 0];

export function Skills({ groups, title, kicker, t, details, children }: Props) {
  const tiers = t.tiers.split("|");
  return (
    <div className="mx-auto max-w-7xl px-6 py-28 md:px-12 md:py-36">
      <SectionHeading index="03" title={title} kicker={kicker} />
      <div className="mt-14 grid gap-x-14 gap-y-12 md:grid-cols-2">
        {groups.map((g) => (
          <Reveal key={g.title}>
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">{g.title}</h3>
            <ul className="mt-5 divide-y border-y">
              {g.skills.map((s, i) => (
                <li key={s.label} className="grid grid-cols-[1.25rem_1fr_auto] items-center gap-x-3 gap-y-2 py-3">
                  {s.mask ? (
                    <span
                      aria-hidden
                      style={{ maskImage: s.mask, WebkitMaskImage: s.mask }}
                      className="size-4 bg-current [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]"
                    />
                  ) : (
                    <span aria-hidden className="mx-auto size-1.5 rounded-full bg-muted-foreground" />
                  )}
                  <span className="text-sm">
                    {s.label}
                    {s.projects > 0 && (
                      <span className="ml-2 font-mono text-[11px] text-muted-foreground">
                        {s.projects} {t.used}
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{tierOf(s.level, tiers)}</span>
                  {/* the track (full width) is what enters the view; the bar follows it. Observing the bar itself failed in
                      Safari: at scaleX(0) it has no width, and WebKit never reports a zero-width box as intersecting */}
                  <motion.div
                    role="meter"
                    aria-label={s.label}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={s.level}
                    aria-valuetext={tierOf(s.level, tiers)}
                    className="col-span-3 h-1 overflow-hidden rounded-full bg-muted"
                    initial="empty"
                    whileInView="full"
                    viewport={{ once: true, margin: "-40px" }}
                  >
                    <motion.div
                      className="h-full origin-left rounded-full bg-coral"
                      style={{ width: `${s.level}%` }}
                      variants={{
                        empty: { scaleX: 0 },
                        // starts once the group's fade-in (Reveal, 0.6 s) is mostly done, and eases in and out so the fill is
                        // seen travelling: with no delay and a strong ease-out it was 84% full while the group was still fading in
                        full: { scaleX: 1, transition: { duration: 1.1, delay: 0.35 + 0.06 * i, ease: [0.65, 0, 0.35, 1] } },
                      }}
                    />
                  </motion.div>
                  <Details fields={s.details} className="col-span-3" />
                </li>
              ))}
            </ul>
            <Details fields={g.details} className="mt-4" />
          </Reveal>
        ))}
      </div>
      <p className="mt-8 font-mono text-[11px] text-muted-foreground">{t.note}</p>
      <Details fields={details} className="mt-10" />
      {children}
    </div>
  );
}
