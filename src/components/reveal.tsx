"use client";

import { motion, type Variants } from "motion/react";
import { jumpedRecently } from "./transition/jump";

const variants: Variants = {
  hidden: { opacity: 0, y: 24 },
  // resolved when the element enters view: after a section jump it appears at once, otherwise it fades up
  shown: (delay: number) => ({
    opacity: 1,
    y: 0,
    transition: jumpedRecently() ? { duration: 0 } : { duration: 0.6, delay, ease: [0.23, 1, 0.32, 1] },
  }),
};

/** Fade-up once on entering the viewport by scrolling. MotionConfig drops the movement under reduced motion. */
export function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      data-reveal
      className={className}
      custom={delay}
      variants={variants}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "-80px" }}
    >
      {children}
    </motion.div>
  );
}
