"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { chapterOffsets, evenTicks, pointerFraction, railToScroll } from "./chapter-math";
import { useActiveSection } from "./navbar/use-active-section";
import { SECTIONS, type SectionId } from "./section-ids";
import { scrollInstant } from "./smooth-scroll";

type Props = { labels: Record<SectionId, string>; title: string };

const maxScroll = () => document.documentElement.scrollHeight - innerHeight;

/**
 * Chapter rail on the right edge. Ticks are evenly spaced and each gap covers one section, so the fill moves
 * through a long section (the pinned carousel) as steadily as through a short one.
 * Click a tick to jump (the #link gets the view transition); drag the rail to scrub.
 */
export function ChapterScrubber({ labels, title }: Props) {
  const active = useActiveSection(SECTIONS);
  const { scrollY } = useScroll();
  const rail = useRef<HTMLDivElement>(null);
  const ticks = evenTicks(SECTIONS.length);
  const [offsets, setOffsets] = useState(() => ticks.map((t) => t * 1000)); // replaced after the first measure
  const [dragging, setDragging] = useState(false);
  const fill = useTransform(scrollY, offsets, ticks); // piecewise: section progress → rail progress

  // section offsets change with fonts, images and resizes
  useEffect(() => {
    const measure = () =>
      setOffsets(chapterOffsets(SECTIONS.map((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? 0) + window.scrollY), maxScroll()));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    return () => ro.disconnect();
  }, []);

  const scrub = (clientY: number) => {
    const r = rail.current?.getBoundingClientRect();
    if (r) scrollInstant(railToScroll(pointerFraction(clientY, r.top, r.height), offsets));
  };

  return (
    <nav aria-label={title} className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 md:block">
      <div
        ref={rail}
        data-cursor="Drag"
        onPointerDown={(e) => {
          if (e.button !== 0 || (e.target as Element).closest("a")) return; // ticks are links: let them click
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          scrub(e.clientY);
        }}
        onPointerMove={(e) => dragging && scrub(e.clientY)}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        className="group/rail relative h-[44vh] w-8 cursor-ns-resize touch-none select-none"
      >
        <div aria-hidden className="absolute inset-y-0 right-[15px] w-0.5 rounded-full bg-foreground/15" />
        <motion.div
          aria-hidden
          style={{ scaleY: fill }}
          className="absolute inset-y-0 right-[15px] w-0.5 origin-top rounded-full bg-coral"
        />
        <ol>
          {SECTIONS.map((id, i) => {
            const on = id === active;
            const passed = i < SECTIONS.indexOf(active);
            return (
              <li key={id} className="absolute right-0 -translate-y-1/2" style={{ top: `${ticks[i] * 100}%` }}>
                <a
                  href={`#${id}`}
                  aria-current={on ? "location" : undefined}
                  className="group flex h-6 items-center justify-end gap-3 rounded-full pl-2 outline-none"
                >
                  {/* label: always for the current chapter on wide screens, otherwise on hover/focus/drag */}
                  <span
                    className={`whitespace-nowrap rounded-full bg-background/80 px-2 py-0.5 font-mono text-[11px] uppercase tracking-widest backdrop-blur transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
                      on ? "text-coral" : "text-muted-foreground"
                    } ${
                      on && !dragging
                        ? "opacity-0 lg:opacity-100"
                        : "pointer-events-none translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 group-hover/rail:opacity-60"
                    } ${dragging && on ? "!opacity-100" : ""}`}
                  >
                    {labels[id]}
                  </span>
                  <span
                    aria-hidden
                    className={`mr-[9px] block size-3.5 rounded-full border-2 transition-[background-color,border-color,scale] duration-200 group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-coral ${
                      on ? "border-coral bg-coral" : passed ? "border-coral bg-background" : "border-foreground/30 bg-background"
                    }`}
                  />
                </a>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
