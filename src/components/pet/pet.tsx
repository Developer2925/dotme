"use client";

import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { useActiveSection } from "../navbar/use-active-section";
import { SECTIONS, type SectionId } from "../section-ids";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useIdleReady } from "@/hooks/use-idle-ready";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { IDLE_SIT_MS, IDLE_SLEEP_MS, POSES, pickPose, shouldShowBubble } from "./pet-state";

const TICK_MS = 150;
const SCROLL_HOLD_MS = 160; // scrolling counts until this long after the last scroll event
const DWELL_MS = 1200; // time in a section before its tip appears
const BUBBLE_MS = 7000;
const HAPPY_MS = 3000;
const SPRING = { stiffness: 80, damping: 22, mass: 0.9 };

type Props = { t: Dictionary["pet"]; nav: Dictionary["nav"] };

/**
 * Companion that walks along the bottom edge as the page scrolls: x follows scroll progress (springy, so it lags),
 * walk frames while scrolling, sits after 600 ms, sleeps after 20 s, points when a section tip is showing.
 * Anything can cheer it on: window.dispatchEvent(new Event("pet:happy")).
 */
export function Pet({ t, nav }: Props) {
  const reduce = useReducedMotion();
  const spritesReady = useIdleReady();
  const active = useActiveSection(SECTIONS);
  const { scrollYProgress } = useScroll();
  const p = useSpring(scrollYProgress, SPRING);

  const [scrolling, setScrolling] = useState(false);
  const [idleBucket, setIdleBucket] = useState(0);
  const [frame, setFrame] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [happy, setHappy] = useState(false);
  const [bubble, setBubble] = useState<SectionId | null>(null);
  const [quiet, setQuiet] = useState(false);
  const [hidden, setHidden] = useState(false);

  const lastScroll = useRef(0);
  const lastActivity = useRef(0);
  const lastY = useRef(0);
  const shown = useRef(new Set<string>());

  // activity tracking
  useEffect(() => {
    if (reduce) return;
    lastY.current = scrollY;
    lastActivity.current = performance.now();
    const onScroll = () => {
      const dy = scrollY - lastY.current;
      lastY.current = scrollY;
      if (Math.abs(dy) < 0.5) return;
      const now = performance.now();
      lastScroll.current = now;
      lastActivity.current = now;
      setDir(dy > 0 ? 1 : -1);
    };
    const onPointer = () => (lastActivity.current = performance.now());
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("pointermove", onPointer, { passive: true });
    const tick = setInterval(() => {
      const now = performance.now();
      const isScrolling = now - lastScroll.current < SCROLL_HOLD_MS;
      const idle = now - lastActivity.current;
      setScrolling(isScrolling);
      if (isScrolling) setFrame((f) => f + 1);
      // bucketed so the component only re-renders when the pose can change
      setIdleBucket(idle >= IDLE_SLEEP_MS ? IDLE_SLEEP_MS : idle >= IDLE_SIT_MS ? IDLE_SIT_MS : 0);
    }, TICK_MS);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("pointermove", onPointer);
      clearInterval(tick);
    };
  }, [reduce]);

  // happy on demand (the contact form fires this on success)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const on = () => {
      lastActivity.current = performance.now(); // cheering counts as activity, so it does not nod off right after
      setHappy(true);
      clearTimeout(timer);
      timer = setTimeout(() => setHappy(false), HAPPY_MS);
    };
    addEventListener("pet:happy", on);
    return () => {
      removeEventListener("pet:happy", on);
      clearTimeout(timer);
    };
  }, []);

  // phones: the projects stage fills the screen down to its card, so the pet and its tip would cover the card. The pet
  // steps aside there (fades out, no tip) and comes back on the next section.
  const phone = useSyncExternalStore(subscribePhone, isPhone, () => false);
  const away = phone && active === "projects";

  // one tip per section per visit, after a short dwell
  useEffect(() => {
    if (reduce || hidden || away || !shouldShowBubble(active, shown.current, quiet)) return;
    let hideTimer: ReturnType<typeof setTimeout>;
    const dwell = setTimeout(() => {
      shown.current.add(active);
      setBubble(active);
      hideTimer = setTimeout(() => setBubble(null), BUBBLE_MS);
    }, DWELL_MS);
    return () => {
      clearTimeout(dwell);
      clearTimeout(hideTimer);
      setBubble(null); // a tip belongs to its section: leaving the section closes it
    };
  }, [active, quiet, hidden, reduce, away]);

  if (reduce || hidden) return null;

  // until the other sprites have loaded (after idle) the pet simply stands
  const pose = spritesReady ? pickPose({ scrolling, idleMs: idleBucket, bubbleOpen: bubble !== null, happy, frame }) : "idle";
  const nextId = SECTIONS[(SECTIONS.indexOf(active) + 1) % SECTIONS.length];
  const nextLabel = active === "contact" ? t.top : t.next.replace("{name}", nav[nextId]);
  // the pinned projects stage has its own controls along the bottom edge; the pet must not steal those clicks
  const interactive = active !== "projects";

  return (
    <motion.div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 transition-opacity duration-200 ${away ? "opacity-0" : "opacity-100"}`}
      aria-hidden={away || undefined}
      style={
        {
          "--p": p,
          "--pet": "clamp(88px, 11vw, 132px)",
          "--bw": "min(18rem, calc(100vw - 1.5rem))", // bubble width
          "--cx": "calc(0.5rem + var(--p) * (100vw - 1rem - var(--pet)) + var(--pet) / 2)", // pet centre x
        } as React.CSSProperties
      }
    >
      <AnimatePresence>
        {bubble && (
          <motion.div
            key={bubble}
            role="status"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, transition: { duration: 0.12 } }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            style={
              {
                transformOrigin: "50% 100%",
                // centred over the pet, kept inside the viewport
                "--bl": "clamp(0.5rem, calc(var(--cx) - var(--bw) / 2), calc(100vw - var(--bw) - 0.5rem))",
              } as React.CSSProperties
            }
            className="pointer-events-none absolute bottom-[calc(var(--pet)+10px)] left-[var(--bl)] w-[var(--bw)] rounded-2xl border bg-popover/90 p-3 pr-9 text-sm shadow-xl backdrop-blur-md"
          >
            <p>{t[bubble]}</p>
            <button
              type="button"
              onClick={() => setHidden(true)}
              className="pointer-events-auto mt-2 font-mono text-[11px] text-muted-foreground underline-offset-2 transition-colors hover-fine:text-foreground hover-fine:underline"
            >
              {t.hide}
            </button>
            <button
              type="button"
              aria-label={t.close}
              onClick={() => {
                setBubble(null);
                setQuiet(true);
              }}
              className="pointer-events-auto absolute right-2 top-2 grid size-6 place-items-center rounded-full text-muted-foreground transition-[transform,color] duration-150 active:scale-[0.95] hover-fine:text-foreground"
            >
              <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            {/* tail points at the pet, clamped inside the bubble */}
            <span
              aria-hidden
              className="absolute -bottom-1.5 size-3 rotate-45 border-b border-r bg-popover"
              style={{ left: "clamp(1rem, calc(var(--cx) - var(--bl) - 6px), calc(100% - 1.75rem))" }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="ml-2 size-[var(--pet)] [translate:calc((100vw-1rem-var(--pet))*var(--p))_0]">
        <a
          href={`#${nextId}`}
          aria-label={nextLabel}
          data-cursor="Next"
          onClick={() => setBubble(null)}
          className={`relative block size-full rounded-full ${interactive && !away ? "pointer-events-auto" : "pointer-events-none"}`}
          tabIndex={away ? -1 : undefined}
        >
          <span
            aria-hidden
            className="absolute bottom-[4%] left-[24%] h-[5%] w-[52%] rounded-[50%] bg-black/25 blur-[2px] dark:bg-black/60"
          />
          <span
            aria-hidden
            className="absolute inset-0 dark:[filter:drop-shadow(0_0_1.5px_rgb(233_228_216/0.7))]"
            style={{ transform: `scaleX(${dir})` }}
          >
            {POSES.filter((name) => name === "idle" || spritesReady).map((name) => (
              // eslint-disable-next-line @next/next/no-img-element -- 14 KB sprites swapped by opacity, nothing for next/image to resize
              <img
                key={name}
                src={`/pet/pet-${name}.webp`}
                alt=""
                width={400}
                height={400}
                draggable={false}
                className={`absolute inset-0 size-full select-none ${name === pose ? "opacity-100" : "opacity-0"}`}
              />
            ))}
          </span>
        </a>
      </div>
    </motion.div>
  );
}

const PHONE = "(max-width: 639px)";
function subscribePhone(onChange: () => void) {
  const mq = matchMedia(PHONE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
const isPhone = () => matchMedia(PHONE).matches;
