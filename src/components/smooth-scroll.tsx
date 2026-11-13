"use client";

import { useReducedMotion } from "motion/react";
import { useEffect } from "react";
import "locomotive-scroll/dist/locomotive-scroll.css";

/** Locomotive Scroll v5 (Lenis, native scroll underneath) — so sticky, IntersectionObserver and useScroll keep working. */
export function SmoothScroll() {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce) return;
    let instance: { destroy(): void } | null = null;
    let cancelled = false;
    import("locomotive-scroll").then(({ default: LocomotiveScroll }) => {
      if (cancelled) return;
      // anchors: Lenis smooth-scrolls in-page #links, so the navbar needs no special handling
      instance = new LocomotiveScroll({ lenisOptions: { lerp: 0.1, anchors: true } });
    });
    return () => {
      cancelled = true;
      instance?.destroy();
    };
  }, [reduce]);

  return null;
}
