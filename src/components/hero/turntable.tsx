"use client";

import Image from "next/image";
import { useReducedMotion, useSpring } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useIdleReady } from "@/hooks/use-idle-ready";
import { FRAMES, STEP, degreesFor, dragAngle, frameFor, snap } from "./turntable-math";

const SPRING = { stiffness: 170, damping: 26 };
const FADE = { duration: 90, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };
const pad = (d: number) => String(d).padStart(3, "0");

type Props = { alt: string; t: { turnDrag: string; turnSwipe: string; turnLabel: string } };

/**
 * Drag (or ←/→) turns the 3D avatar through 8 registered frames. No-flicker contract (Figma motion spec):
 * all frames stacked in one box, only opacity changes, the incoming frame fades in on top of a fully opaque
 * outgoing one, and pointer moves never touch React state (refs + rAF). The control appears once every frame
 * has decoded; until then only frame 000 shows.
 */
export function Turntable({ alt, t }: Props) {
  const reduce = useReducedMotion();
  const idle = useIdleReady();
  const [ready, setReady] = useState(false);
  const stack = useRef<HTMLDivElement>(null);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const readouts = useRef<(HTMLSpanElement | null)[]>([]);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const angle = useSpring(0, SPRING);
  const target = useRef(0);
  const shown = useRef(0);
  const top = useRef(1);
  const fading = useRef<Animation | null>(null);
  const drag = useRef<{ id: number; x: number; start: number } | null>(null);
  const frame = useRef(0);
  const reduceRef = useRef(reduce);
  reduceRef.current = reduce;

  useEffect(() => {
    if (!idle) return;
    let live = true;
    Promise.all(imgs.current.map((el) => (el ? el.decode() : Promise.reject(new Error("frame not mounted")))))
      .then(() => live && setReady(true))
      .catch(() => {}); // a frame that cannot decode leaves the avatar still, at 000
    return () => {
      live = false;
    };
  }, [idle]);

  useEffect(() => {
    const show = (next: number) => {
      const cur = shown.current;
      if (next === cur) return;
      const els = imgs.current;
      fading.current?.finish(); // the frame still fading in snaps to full, so it can sit under the next one
      els.forEach((el, i) => {
        if (el && i !== cur && i !== next) el.style.opacity = "0";
      });
      const inc = els[next];
      const out = els[cur];
      if (!inc) return;
      shown.current = next;
      inc.style.zIndex = String(++top.current);
      inc.style.opacity = "1";
      if (reduceRef.current) {
        if (out) out.style.opacity = "0";
        return;
      }
      const a = inc.animate([{ opacity: 0 }, { opacity: 1 }], FADE);
      fading.current = a;
      a.onfinish = () => {
        if (fading.current !== a) return;
        fading.current = null;
        if (out && shown.current === next) out.style.opacity = "0";
      };
    };
    return angle.on("change", (v) => {
      show(frameFor(v));
      const deg = degreesFor(v);
      for (const r of readouts.current) if (r) r.textContent = `${pad(deg)}°`;
      bars.current.forEach((b, i) => b?.toggleAttribute("data-on", i === deg / STEP));
      stack.current?.setAttribute("aria-valuenow", String(deg));
      stack.current?.setAttribute("aria-valuetext", `${pad(deg)}°`);
    });
  }, [angle]);

  const turnTo = (a: number) => {
    target.current = a;
    if (reduceRef.current) angle.jump(a);
    else angle.set(a);
  };
  const schedule = () => {
    if (!frame.current) frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      turnTo(target.current);
    });
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const end = (e: React.PointerEvent) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    stack.current?.style.removeProperty("will-change");
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    turnTo(snap(target.current));
  };

  return (
    <>
      <div
        ref={stack}
        data-no-water
        role={ready ? "slider" : undefined}
        tabIndex={ready ? 0 : undefined}
        aria-label={ready ? t.turnLabel : undefined}
        aria-valuemin={ready ? 0 : undefined}
        aria-valuemax={ready ? 315 : undefined}
        aria-valuenow={ready ? 0 : undefined}
        aria-valuetext={ready ? "000°" : undefined}
        style={{ contain: "layout paint", touchAction: "pan-y" }}
        className={`absolute inset-0 select-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--chart-1)] focus-visible:ring-offset-4 focus-visible:ring-offset-background ${ready ? "cursor-grab active:cursor-grabbing" : ""}`}
        onPointerDown={(e) => {
          if (!ready || drag.current || e.button !== 0) return; // one finger at a time
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {} // a pointer that is already gone: the drag still works while it stays over the avatar
          drag.current = { id: e.pointerId, x: e.clientX, start: target.current };
          e.currentTarget.style.willChange = "opacity";
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          target.current = dragAngle(d.start, e.clientX - d.x);
          schedule();
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onKeyDown={(e) => {
          const step = { ArrowRight: STEP, ArrowUp: STEP, ArrowLeft: -STEP, ArrowDown: -STEP }[e.key];
          if (e.key === "Home") turnTo(Math.round(target.current / 360) * 360); // nearest 000°, without spinning round
          else if (step) turnTo(snap(target.current) + step);
          else return;
          e.preventDefault();
        }}
      >
        {FRAMES.filter((_, i) => i === 0 || idle).map((f, i) => (
          <Image
            key={f}
            ref={(el) => void (imgs.current[i] = el)}
            src={`/avatar3d/avatar3d-${f}.webp`}
            alt={i === 0 ? alt : ""}
            aria-hidden={i !== 0 || undefined}
            fill
            sizes="(min-width: 1024px) 680px, 100vw"
            priority={i === 0}
            loading={i === 0 ? undefined : "eager"} // mounted after idle already; lazy would only delay the control
            draggable={false}
            className={`pointer-events-none object-contain ${i === 0 ? "" : "opacity-0"}`}
          />
        ))}
      </div>

      {/* the readout: shown once every frame has decoded */}
      <div
        aria-hidden
        className={`pointer-events-none absolute left-1/2 top-[-13%] flex -translate-x-1/2 items-center gap-2.5 whitespace-nowrap font-geist-mono text-[11px] text-[var(--hero-3)] transition-opacity duration-300 lg:top-[-18.8%] lg:text-xs ${ready ? "opacity-100" : "opacity-0"}`}
      >
        <span ref={(el) => void (readouts.current[0] = el)} className="text-foreground lg:hidden">000°</span>
        <span className="lg:hidden">·</span>
        <span className="lg:hidden">{t.turnSwipe}</span>
        <span ref={(el) => void (readouts.current[1] = el)} className="hidden text-foreground lg:inline">000°</span>
        <span className="hidden items-center gap-2.5 lg:flex">
          {FRAMES.map((f, i) => (
            <span
              key={f}
              ref={(el) => void (bars.current[i] = el)}
              data-on={i === 0 || undefined}
              className="h-0.5 w-1.5 rounded-[1px] bg-[var(--hero-3)] data-[on]:w-[18px] data-[on]:bg-[var(--chart-1)]"
            />
          ))}
        </span>
        <span className="hidden lg:inline">{t.turnDrag}</span>
      </div>
    </>
  );
}
