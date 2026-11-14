"use client";

import { motion, useMotionValueEvent } from "motion/react";
import { useState } from "react";
import { activeStep } from "@/hooks/scroll-math";
import { useScrollTrack } from "@/hooks/use-scroll-track";
import { Details } from "@/components/details";
import type { ResolvedField } from "@/lib/content/resolve";
import { SectionHeading } from "../section-heading";

export type StepItem = { school: string; degree: string; period: string; note: string; details?: ResolvedField[] };

export function Education({ steps, title, kicker, details }: { steps: StepItem[]; title: string; kicker: string; details?: ResolvedField[] }) {
  const { wrapper, track, x, progress, distance, pinned } = useScrollTrack();
  const [active, setActive] = useState(0);
  useMotionValueEvent(progress, "change", (p) => setActive(activeStep(p, steps.length)));

  return (
    <>
    <div ref={wrapper} style={pinned ? { height: `calc(100svh + ${distance}px)` } : undefined} className="relative">
      <div className={pinned ? "sticky top-0 flex h-svh flex-col justify-center overflow-clip py-10" : "py-24"}>
        <div className="mx-auto w-full max-w-7xl px-6 md:px-12">
          <SectionHeading index="05" title={title} kicker={kicker} />
          {/* stepper rail */}
          <ol aria-label={title} className="relative mt-12 flex justify-between">
            <div aria-hidden className="absolute inset-x-0 top-[7px] h-px bg-border" />
            <motion.div aria-hidden style={{ scaleX: progress }} className="absolute inset-x-0 top-[7px] h-px origin-left bg-coral" />
            {steps.map((s, i) => (
              <li key={s.period} aria-current={i === active ? "step" : undefined} className="relative flex flex-col items-center gap-3">
                <span
                  className={`size-[15px] rounded-full border-2 transition-colors duration-300 ${
                    i <= active ? "border-coral bg-coral" : "border-border bg-background"
                  }`}
                />
                <span className={`font-mono text-[11px] transition-colors duration-300 ${i === active ? "text-foreground" : "text-muted-foreground"}`}>
                  {s.period.split(" ")[0]}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className={`mt-12 ${pinned ? "" : "snap-x snap-mandatory overflow-x-auto pb-4"}`}>
          <motion.ul ref={track} style={pinned ? { x } : undefined} className="flex w-max gap-6 px-6 md:px-12">
            {steps.map((s, i) => (
              <li
                key={s.period}
                // inactive steps recede by scale and background only: dimming with opacity dropped their text to a 2:1 contrast ratio
                className={`@container w-[80vw] shrink-0 snap-center rounded-3xl border p-6 transition-[background-color,transform] duration-500 ease-out sm:p-8 md:w-[40vw] lg:p-10 ${
                  i === active || !pinned ? "bg-card" : "scale-[0.96] bg-background"
                }`}
              >
                <p className="font-mono text-xs uppercase tracking-widest text-coral">
                  {String(i + 1).padStart(2, "0")} · {s.period}
                </p>
                {/* sized by the card's own width (cqi), not the screen: the cards are a fixed share of the viewport, so a fixed size
                    overflowed narrow ones ("Telecommunication" at 36 px in a 227 px card) */}
                <h3 className="mt-4 font-serif text-[clamp(1.25rem,9cqi,2.25rem)] leading-tight tracking-tight [overflow-wrap:anywhere] hyphens-auto">
                  {s.degree}
                </h3>
                <p className="mt-2 text-[clamp(0.875rem,4.5cqi,1rem)] text-muted-foreground [overflow-wrap:anywhere]">{s.school}</p>
                <p className="mt-6 text-sm leading-relaxed [overflow-wrap:anywhere]">{s.note}</p>
                <Details fields={s.details} className="mt-4" />
              </li>
            ))}
          </motion.ul>
        </div>
      </div>
    </div>
    {details?.length ? (
      <div className="mx-auto max-w-7xl px-6 pb-16 md:px-12">
        <Details fields={details} />
      </div>
    ) : null}
    </>
  );
}
