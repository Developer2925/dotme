"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

/** `flat`: inside a card (the card rounds and clips), no scroll drift, whole screenshot shown (phone shots are portrait). */
type Props = { src: string; alt: string; fallback: string; flat?: boolean };

/** Featured cover (16:10). Figma: inner image scaled 1.12, drifting −8% → +8% while the card crosses the viewport. */
export function ProjectCover({ src, alt, fallback, flat = false }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-8%", "8%"]);
  return (
    <div ref={ref} className={`relative aspect-[16/10] w-full overflow-hidden bg-accent [contain:paint] ${flat ? "" : "rounded-[20px]"}`}>
      {src && flat ? (
        // sized to the screenshot itself (not the letterbox), so the rounded corners land on the image
        <div className="absolute inset-6 flex items-center justify-center">
          <Image src={src} alt={alt} width={1600} height={1000} sizes="(min-width: 1024px) 45vw, 1px" className="h-auto max-h-full w-auto max-w-full rounded-xl" />
        </div>
      ) : src ? (
        <motion.div className="absolute inset-0" style={reduce ? undefined : { y, scale: 1.12 }}>
          <Image src={src} alt={alt} fill sizes="(min-width: 1024px) 53vw, 100vw" className="object-cover" />
        </motion.div>
      ) : (
        // no cover uploaded yet: the project name, quietly, instead of an empty box
        <div aria-hidden className="absolute inset-0 grid place-items-center font-geist-mono text-sm text-[var(--hero-3)]">
          {fallback}
        </div>
      )}
    </div>
  );
}
