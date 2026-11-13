"use client";

import Image from "next/image";
import { motion, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useIdleReady } from "@/hooks/use-idle-ready";
import { pickPose, POSES, type Pose } from "./pose";

const GLANCES: Pose[] = ["c", "e", "c", "nw", "w", "c", "ne", "se"];
const FACE_Y = 0.28; // face centre as a fraction of image height
const TILT = { stiffness: 120, damping: 18, mass: 0.6 };

export type ChipData = { label: string; mask: string };

type Props = { alt: string; chips: ChipData[] };

export function Avatar({ alt, chips }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const idle = useIdleReady();
  const loaded = useRef(new Set<Pose>(["c"])); // poses whose image has arrived; others are never selected early
  const [pose, setPose] = useState<Pose>("c");
  const [prev, setPrev] = useState<Pose | null>(null);
  const rotateX = useSpring(0, TILT);
  const rotateY = useSpring(0, TILT);

  // keep the outgoing pose fully opaque under the incoming one, so the body never goes see-through mid-fade
  const current = useRef<Pose>("c");
  const show = useRef((next: Pose) => {
    if (current.current === next || !loaded.current.has(next)) return;
    setPrev(current.current);
    current.current = next;
    setPose(next);
  }).current;

  useEffect(() => {
    if (!prev) return;
    const t = setTimeout(() => setPrev(null), 180);
    return () => clearTimeout(t);
  }, [prev, pose]);

  useEffect(() => {
    if (reduce) return;
    const el = ref.current;
    if (!el) return;

    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) {
      // touch screens have no cursor: glance around slowly instead
      let i = 0;
      const id = setInterval(() => show(GLANCES[++i % GLANCES.length]), 2200);
      return () => clearInterval(id);
    }

    let frame = 0;
    let pointer = { x: innerWidth / 2, y: innerHeight / 2 };
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const dx = pointer.x - (r.left + r.width / 2);
      const dy = pointer.y - (r.top + r.height * FACE_Y);
      show(pickPose(dx, dy, r.width * 0.12));
      rotateY.set(Math.max(-1, Math.min(1, dx / (innerWidth / 2))) * 8);
      rotateX.set(Math.max(-1, Math.min(1, dy / (innerHeight / 2))) * -6);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onMove = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY };
      schedule();
    };
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("scroll", schedule, { passive: true });
    return () => {
      removeEventListener("pointermove", onMove);
      removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, [reduce, rotateX, rotateY, show]);

  return (
    <motion.div
      ref={ref}
      style={reduce ? undefined : { rotateX, rotateY, transformPerspective: 1000 }}
      className="relative aspect-square w-full max-w-[34rem]"
    >
      {/* no preserve-3d: in Chrome it made the pose layer vanish; chip depth is faked with parallax instead */}
      <div className="absolute inset-0">
        <div aria-hidden className="absolute inset-[14%] rounded-full bg-coral/15 blur-3xl dark:bg-coral/25" />
        <div aria-hidden className="absolute inset-x-[18%] bottom-0 top-[30%] rounded-t-full bg-secondary/60 dark:bg-[#2a2622]" />
        {POSES.filter((p) => p === "c" || idle).map((p) => (
          <Image
            key={p}
            onLoad={() => loaded.current.add(p)}
            src={`/avatar/avatar-${p}.webp`}
            alt={p === "c" ? alt : ""}
            aria-hidden={p !== "c" || undefined}
            fill
            sizes="(min-width: 768px) 560px, 90vw"
            priority={p === "c"}
          fetchPriority={p === "c" ? "high" : "auto"}
          loading={p === "c" ? undefined : "eager"} // the other poses mount after idle; lazy-loading them again would only delay them
          decoding={p === "c" ? "sync" : "async"}
            draggable={false}
            className={`select-none object-contain ${
              p === pose
                ? "z-10 opacity-100 transition-opacity duration-150 ease-out"
                : p === prev
                  ? "z-0 opacity-100"
                  : "opacity-0"
            }`}
          />
        ))}
      </div>
      {chips.map((chip, i) => (
        <Chip key={chip.label} chip={chip} spot={CHIP_SPOTS[i % CHIP_SPOTS.length]} depth={1 + (i % 3)} rotateX={rotateX} rotateY={rotateY} />
      ))}
    </motion.div>
  );
}

const CHIP_SPOTS = [
  "left-[0%] top-[20%]",
  "right-[0%] top-[8%]",
  "right-[-4%] top-[36%]",
  "left-[-4%] top-[42%]",
  "right-[2%] top-[64%]",
  "left-[0%] top-[70%]",
  "left-[8%] top-[3%]",
  "right-[16%] bottom-[2%]",
  "left-[14%] bottom-[8%]",
];

type ChipProps = { chip: ChipData; spot: string; depth: number; rotateX: MotionValue<number>; rotateY: MotionValue<number> };

/** Nearer chips (higher depth) drift further with the tilt, which reads as depth. */
function Chip({ chip, spot, depth, rotateX, rotateY }: ChipProps) {
  const x = useTransform(rotateY, (v) => v * depth * 2.5);
  const y = useTransform(rotateX, (v) => v * depth * -2.5);
  return (
    <motion.span
      aria-hidden
      style={{ x, y }}
      className={`absolute z-20 flex items-center gap-1.5 rounded-full border bg-card/80 py-1 pl-2 pr-3 font-mono text-xs text-muted-foreground shadow-lg backdrop-blur ${spot}`}
    >
      <span
        aria-hidden
        style={{ maskImage: chip.mask, WebkitMaskImage: chip.mask }}
        className="size-3.5 shrink-0 bg-current [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]"
      />
      {chip.label}
    </motion.span>
  );
}
