"use client";

import { motion } from "motion/react";
import { useElementProgress } from "@/hooks/use-scroll-track";
import { Details } from "@/components/details";
import type { ResolvedField } from "@/lib/content/resolve";
import { Reveal } from "../reveal";
import { SectionHeading } from "../section-heading";

export type RoleItem = { company: string; title: string; period: string; place: string; points: string[]; details?: ResolvedField[] };

export function Experience({ roles, title, kicker, details }: { roles: RoleItem[]; title: string; kicker: string; details?: ResolvedField[] }) {
  const { ref, progress } = useElementProgress(0.65);

  return (
    <div className="mx-auto max-w-7xl px-6 py-28 md:px-12 md:py-36">
      <SectionHeading index="04" title={title} kicker={kicker} />
      <div ref={ref} className="relative mt-14 md:ml-[30%]">
        {/* rail + scroll-drawn line */}
        <div aria-hidden className="absolute bottom-0 left-[7px] top-2 w-px bg-border" />
        <motion.div aria-hidden style={{ scaleY: progress }} className="absolute bottom-0 left-[7px] top-2 w-px origin-top bg-coral" />
        <ol className="space-y-14">
          {roles.map((r, i) => (
            <li key={`${r.company}-${r.period}`} className="relative pl-10">
              <span
                aria-hidden
                className={`absolute left-0 top-1.5 size-[15px] rounded-full border-2 ${i === 0 ? "border-coral bg-coral" : "border-border bg-background"}`}
              />
              <Reveal>
                <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                  {r.period} · {r.place}
                </p>
                <h3 className="mt-2 font-serif text-2xl tracking-tight md:text-3xl">{r.title}</h3>
                <p className="mt-1 text-muted-foreground">{r.company}</p>
                {r.points.length > 0 && (
                  <ul className="mt-4 space-y-2 text-sm leading-relaxed">
                    {r.points.map((pt) => (
                      <li key={pt} className="flex gap-3">
                        <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-coral" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                )}
                <Details fields={r.details} className="mt-4" />
              </Reveal>
            </li>
          ))}
        </ol>
        <Details fields={details} className="mt-14" />
      </div>
    </div>
  );
}
