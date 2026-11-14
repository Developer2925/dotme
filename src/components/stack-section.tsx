"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

type Props = { id: string; first?: boolean; last?: boolean; label?: string; className?: string; children: React.ReactNode };

/**
 * Sections stack: each sticks once its bottom reaches the viewport bottom, and the next one slides over it.
 * The covered section recedes (scale + dim). Siblings must share one parent for sticky to work.
 */
export function StackSection({ id, first, last, label, className = "", children }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  // nothing slides over the last section, so it never recedes. Without this, a phone's collapsing address bar changed
  // innerHeight under it, it scaled down from the top and the dimmed section behind showed at its right and bottom edges.
  const recede = !useReducedMotion() && !last;
  const [top, setTop] = useState(0);

  // tall sections stick by their bottom edge, so all their content scrolls past first
  useLayoutEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const measure = () => setTop(Math.min(0, innerHeight - el.offsetHeight));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      removeEventListener("resize", measure);
    };
  }, []);

  // How far the next section has slid over this one: 0 while this section's end is at or below the viewport bottom,
  // 1 once it reaches the top. Read from live layout on every scroll, never from a cached offset: a cached one went stale
  // when sections above changed height after load, and the dim overlay flashed on after a jump.
  // JS-driven on purpose: Motion's native ViewTimeline path collapsed this range to 0%–0%.
  const { scrollY: pageY } = useScroll();
  const progress = useTransform(pageY, () => {
    const end = endRef.current;
    return end ? clamp01(1 - end.getBoundingClientRect().top / innerHeight) : 0;
  });
  const scale = useTransform(progress, (p) => 1 - p * 0.08);
  const dim = useTransform(progress, (p) => p * 0.55);
  // The overlay only exists while the section is partly covered. Untouched (0) or fully covered (1) it is hidden: a solid
  // overlay is composited at once, so right after a jump Safari showed the covered sections' black overlays before it
  // had painted the target section, a black (or, in light theme, dark) flash. Hidden, an unpainted frame is page colour.
  const dimShown = useTransform(progress, (p) => (p > 0 && p < 1 ? "visible" : "hidden"));

  return (
    <>
      {/* non-sticky marker: anchors and the navbar measure this, not the stuck section */}
      <div id={id} data-section aria-hidden className="h-0" />
      <section
        ref={sectionRef}
        aria-label={label}
        style={{ top }}
        // at least one full screen in view: each later section overlaps the one before by 2rem (-mt-8), so the first needs
        // 2rem extra to keep the next one's top out of view, and the rest 4rem (2rem under the previous, 2rem under the next)
        className={`sticky w-full overflow-clip bg-background ${
          first
            ? "min-h-[calc(100svh+2rem)]"
            : "-mt-8 min-h-[calc(100svh+4rem)] rounded-t-[2rem] border-t shadow-[0_-12px_40px_rgb(0_0_0/var(--shadow-opacity))]"
        } ${className}`}
      >
        {/* overflow-clip, not hidden: hidden makes a scroll container and breaks nested sticky tracks */}
        <motion.div className="relative z-0" style={recede ? { scale, transformOrigin: "50% 0%" } : undefined}>
          {children}
        </motion.div>
        {recede && (
          <motion.div aria-hidden style={{ opacity: dim, visibility: dimShown }} className="pointer-events-none absolute inset-0 z-10 bg-black" />
        )}
      </section>
      <div ref={endRef} aria-hidden className="h-0" />
    </>
  );
}
