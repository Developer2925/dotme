"use client";

import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useState } from "react";

const RING = { stiffness: 450, damping: 38, mass: 0.6 };

/** Coral dot + trailing ring. Fine pointers only; native cursor comes back if this never mounts. */
export function Cursor() {
  const reduce = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [hover, setHover] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, RING);
  const ry = useSpring(y, RING);

  useEffect(() => {
    if (reduce || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    setEnabled(true);
    const root = document.documentElement;
    root.classList.add("has-custom-cursor");

    const onMove = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
      const target = (e.target as Element | null)?.closest?.("a, button, [data-cursor]");
      setHover(!!target);
      setLabel(target?.getAttribute("data-cursor") ?? null);
    };
    const onLeave = () => setVisible(false);
    addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      root.classList.remove("has-custom-cursor");
      removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [reduce, x, y]);

  if (!enabled) return null;

  return (
    <div aria-hidden className={`pointer-events-none fixed inset-0 z-[90] transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}>
      <motion.div style={{ x, y }} className="absolute -left-[3px] -top-[3px] size-1.5 rounded-full bg-coral" />
      <motion.div style={{ x: rx, y: ry }} className="absolute left-0 top-0">
        <motion.div
          animate={{ scale: label ? 2.6 : hover ? 1.6 : 1, opacity: hover ? 1 : 0.6 }}
          transition={{ type: "spring", duration: 0.35, bounce: 0.15 }}
          className="absolute -left-4 -top-4 size-8 rounded-full border border-coral bg-coral/5"
        />
        <AnimatePresence>
          {label && (
            <motion.span
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              className="absolute -translate-x-1/2 -translate-y-1/2 font-mono text-[11px] uppercase tracking-widest text-coral"
            >
              {label}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
