"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

type Props = { id: string; first?: boolean; label?: string; className?: string; children: React.ReactNode };

/**
 * Sections stack: each sticks once its bottom reaches the viewport bottom, and the next one slides over it.
 * The covered section recedes (scale + dim). Siblings must share one parent for sticky to work.
 */
export function StackSection({ id, first, label, className = "", children }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [top, setTop] = useState(0);
  const [cover, setCover] = useState({ start: Infinity, span: 1 });

  // tall sections stick by their bottom edge, so all their content scrolls past first.
  // cover.start: scrollY at which the next section starts sliding over this one.
  useLayoutEffect(() => {
    const el = sectionRef.current;
    const end = endRef.current;
    if (!el || !end) return;
    const measure = () => {
      setTop(Math.min(0, innerHeight - el.offsetHeight));
      const endY = end.getBoundingClientRect().top + scrollY;
      setCover({ start: endY - innerHeight, span: innerHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      removeEventListener("resize", measure);
    };
  }, []);

  // JS-driven on purpose: Motion's native ViewTimeline path collapsed this range to 0%–0%
  const { scrollY: pageY } = useScroll();
  const progress = useTransform(pageY, (y) => clamp01((y - cover.start) / cover.span));
  const scale = useTransform(progress, (p) => 1 - p * 0.08);
  const dim = useTransform(progress, (p) => p * 0.55);

  return (
    <>
      {/* non-sticky marker: anchors and the navbar measure this, not the stuck section */}
      <div id={id} data-section aria-hidden className="h-0" />
      <section
        ref={sectionRef}
        aria-label={label}
        style={{ top }}
        className={`sticky overflow-clip bg-background ${
          first ? "" : "-mt-8 rounded-t-[2rem] border-t shadow-[0_-12px_40px_rgb(0_0_0/var(--shadow-opacity))]"
        } ${className}`}
      >
        {/* overflow-clip, not hidden: hidden makes a scroll container and breaks nested sticky tracks */}
        <motion.div className="relative z-0" style={reduce ? undefined : { scale, transformOrigin: "50% 0%" }}>
          {children}
        </motion.div>
        {!reduce && (
          <motion.div aria-hidden style={{ opacity: dim }} className="pointer-events-none absolute inset-0 z-10 bg-black" />
        )}
      </section>
      <div ref={endRef} aria-hidden className="h-0" />
    </>
  );
}
