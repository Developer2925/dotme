"use client";

import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { chapterOffsets, evenTicks, falloff } from "./chapter-math";
import { useActiveSection } from "./navbar/use-active-section";
import { SECTIONS, type SectionId } from "./section-ids";

type Props = { labels: Record<SectionId, string>; t: Dictionary["chapters"] };

const PER = 4; // lines per chapter; the first one marks the chapter start
const GAP = 14; // px between lines
const RADIUS = 4.5; // lines affected around the pointer
const BASE = 14; // px, resting line length
const EXTRA = 30; // px added at the pointer
const SPRING = { stiffness: 420, damping: 38, mass: 0.6 };

const sectionOf = (line: number) => Math.min(SECTIONS.length - 1, Math.max(0, Math.round(line / PER)));

/**
 * Dock-style chapter scrubber: lines near the pointer grow and darken, a card names the chapter.
 * Hover and keyboard focus write the same pointer value, so the two never fight.
 */
export function ChapterScrubber({ labels, t }: Props) {
  const reduce = useReducedMotion();
  const active = useActiveSection(SECTIONS);
  const pointer = useMotionValue(0); // in line units
  const shown = useMotionValue(0); // 0 resting, 1 magnified
  const p = useSpring(pointer, reduce ? { duration: 0 } : SPRING);
  const k = useSpring(shown, reduce ? { duration: 0 } : SPRING);
  const [card, setCard] = useState<number | null>(null); // section index under the pointer

  // scroll position in line units (piecewise: each chapter's lines span that section) to mark lines already passed
  const { scrollY } = useScroll();
  const [offsets, setOffsets] = useState(() => evenTicks(SECTIONS.length).map((x) => x * 1000));
  const progress = useTransform(scrollY, offsets, SECTIONS.map((_, i) => i * PER));
  useEffect(() => {
    const measure = () =>
      setOffsets(
        chapterOffsets(
          SECTIONS.map((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? 0) + window.scrollY),
          document.documentElement.scrollHeight - innerHeight,
        ),
      );
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    return () => ro.disconnect();
  }, []);

  const point = (line: number) => {
    pointer.set(line);
    shown.set(1);
    setCard(sectionOf(line));
  };
  const release = () => {
    shown.set(0);
    setCard(null);
  };

  const cardY = useTransform(p, (v) => v * GAP + GAP / 2);

  return (
    <nav aria-label={t.title} className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 md:block">
      <ol
        onPointerMove={(e) => point((e.clientY - e.currentTarget.getBoundingClientRect().top) / GAP - 0.5)}
        onPointerLeave={release}
        className="relative w-12"
      >
        {SECTIONS.map((id, si) => (
          <li key={id}>
            {/* one link per chapter covers its lines: click anywhere in the block to jump (view transition) */}
            <a
              href={`#${id}`}
              aria-current={id === active ? "location" : undefined}
              aria-label={`${String(si + 1).padStart(2, "0")} ${labels[id]}: ${t[id]}`}
              onFocus={() => point(si * PER)}
              onBlur={release}
              className="block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-coral"
            >
              {Array.from({ length: PER }, (_, j) => (
                <Line key={j} i={si * PER + j} major={j === 0} current={id === active && j === 0} p={p} k={k} progress={progress} />
              ))}
            </a>
          </li>
        ))}
      </ol>

      <AnimatePresence>
        {card !== null && (
          <motion.div
            aria-hidden
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12 } }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            style={{ y: cardY }}
            className="pointer-events-none absolute right-16 top-0 w-64 origin-right -translate-y-1/2 rounded-2xl border bg-card p-4 shadow-xl"
          >
            <p className="font-mono text-xs tabular-nums text-muted-foreground">
              {String(card + 1).padStart(2, "0")} / {String(SECTIONS.length).padStart(2, "0")}
            </p>
            <p className="mt-1 truncate font-semibold">{labels[SECTIONS[card]]}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t[SECTIONS[card]]}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

type LineProps = { i: number; major: boolean; current: boolean; p: MotionValue<number>; k: MotionValue<number>; progress: MotionValue<number> };

function Line({ i, major, current, p, k, progress }: LineProps) {
  const near = useTransform([p, k], ([pv, kv]: number[]) => kv * falloff(i - pv, RADIUS));
  const width = useTransform(near, (n) => (major ? BASE + 4 : BASE) + EXTRA * n);
  // passed lines read stronger; the pointer darkens lines further
  const opacity = useTransform([near, progress], ([n, pr]: number[]) => Math.min(1, (i <= pr ? 0.55 : 0.22) + (major ? 0.1 : 0) + 0.55 * n));
  return (
    <div className="flex items-center justify-end" style={{ height: GAP }}>
      <motion.span
        aria-hidden
        style={{ width, opacity }}
        className={`block h-[2px] rounded-full ${current ? "bg-coral" : "bg-foreground"}`}
      />
    </div>
  );
}
