"use client";

import { useReducedMotion, useScroll, useTransform } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { progressBetween } from "./scroll-math";

/** Document y of an element inside a stacked section, unaffected by the section being stuck. */
export function naturalTop(el: HTMLElement) {
  const section = el.closest("section");
  const marker = section?.previousElementSibling as HTMLElement | null;
  if (!section || !marker) return el.getBoundingClientRect().top + scrollY;
  let y = 0;
  for (let n: HTMLElement | null = el; n && n !== section; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
  return marker.getBoundingClientRect().top + scrollY + y;
}

/**
 * Pinned horizontal track: the wrapper is made tall enough that scrolling it vertically
 * slides the track left by its overflow. Reduced motion → no pinning (caller renders a normal scroller).
 */
export function useScrollTrack(deps: unknown[] = []) {
  const wrapper = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const reduce = useReducedMotion();
  const [m, setM] = useState({ start: 0, distance: 0 });

  useLayoutEffect(() => {
    const w = wrapper.current;
    const t = track.current;
    if (!w || !t || reduce) return;
    const measure = () => {
      const distance = Math.max(0, t.scrollWidth - (t.parentElement?.clientWidth ?? innerWidth));
      setM({ start: naturalTop(w), distance });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    ro.observe(t);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deps let callers re-measure when track content changes
  }, [reduce, ...deps]);

  const { scrollY } = useScroll();
  const progress = useTransform(scrollY, (y) => progressBetween(y, m.start, m.start + m.distance));
  const x = useTransform(progress, (p) => -p * m.distance);

  return { wrapper, track, progress, x, distance: m.distance, pinned: !reduce };
}

/** 0 → 1 while the element passes a line at `at` × viewport height (JS-driven, see stack-section). */
export function useElementProgress(at = 0.7) {
  const ref = useRef<HTMLDivElement>(null);
  const [m, setM] = useState({ start: Infinity, end: Infinity });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const top = naturalTop(el) - innerHeight * at;
      setM({ start: top, end: top + el.offsetHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    return () => ro.disconnect();
  }, [at]);

  const { scrollY } = useScroll();
  const progress = useTransform(scrollY, (y) => progressBetween(y, m.start, m.end));
  return { ref, progress };
}
