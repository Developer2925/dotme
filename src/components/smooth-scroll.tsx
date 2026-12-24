"use client";

import { useReducedMotion } from "motion/react";
import { useEffect } from "react";
import "locomotive-scroll/dist/locomotive-scroll.css";

/** Locomotive Scroll v5 (Lenis, native scroll underneath) — so sticky, IntersectionObserver and useScroll keep working. */
type Instance = { destroy(): void; scrollTo(target: HTMLElement | number, options?: { immediate?: boolean; force?: boolean }): void };
let current: Instance | null = null;

/** Jump without the smooth glide (section jumps, scrubbing). Falls back to native scroll before Lenis loads. */
export function scrollInstant(target: HTMLElement | number) {
  if (current) current.scrollTo(target, { immediate: true, force: true });
  else if (typeof target === "number") scrollTo({ top: target, behavior: "instant" });
  else target.scrollIntoView({ behavior: "instant", block: "start" });
}

/**
 * prevent: CSS selector whose elements (and their children) keep native scrolling, e.g. dialogs and listboxes.
 * nested: inner scroll boxes (text areas) scroll first; at their end the page takes over.
 */
export function SmoothScroll({ prevent, nested = false }: { prevent?: string; nested?: boolean } = {}) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce) return;
    let instance: Instance | null = null;
    let cancelled = false;
    import("locomotive-scroll").then(({ default: LocomotiveScroll }) => {
      if (cancelled) return;
      // in-page #links are handled by TransitionProvider (jump + view transition), not glided through by Lenis
      instance = new LocomotiveScroll({
        lenisOptions: { lerp: 0.1, allowNestedScroll: nested, prevent: prevent ? (node: HTMLElement) => !!node.closest?.(prevent) : undefined },
      }) as unknown as Instance;
      current = instance;
    });
    return () => {
      cancelled = true;
      if (current === instance) current = null;
      instance?.destroy();
    };
  }, [reduce, prevent, nested]);

  return null;
}
