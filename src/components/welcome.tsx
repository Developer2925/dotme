"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { barValue, imageLoaded, settleAll } from "./preload";

type Props = { text: string; sub: string; loadingLabel: string };

const MIN_MS = 1400; // first visit in a tab: long enough for the stamp and the greeting
const REPEAT_MS = 500; // a reload in the same tab: quick, no stamp
const MAX_MS = 8000; // a slow asset never holds the page
const TICKS = 8;
const SEEN = "welcome-seen";
const EASE_IN_OUT = "cubic-bezier(0.77,0,0.175,1)";
// the screen belongs to a page load: a language switch remounts the layout in the same document and must not show it again
let shown = false;

/**
 * Figma 17:12 welcome loader. Giant オム kana, a hanko seal that stamps in, ようこそ, and 8 ticks that fill as real
 * progress crosses n/8. It covers the page while fonts, every image (decoded, so the first avatar drag never flickers)
 * and the case-study routes load. On exit the seal flies to the nav logo while the panel lifts; the kana stays put.
 * Server-rendered visible, so the page never flashes underneath; hidden by a noscript rule if scripts are off.
 */
export function Welcome({ text, sub, loadingLabel }: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<"loading" | "leaving" | "gone">(shown ? "gone" : "loading");
  const [value, setValue] = useState(0);
  const [repeat, setRepeat] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const seal = useRef<HTMLDivElement>(null);
  const kana = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (shown) return;
    shown = true;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let again = false;
    try {
      again = sessionStorage.getItem(SEEN) === "1";
      sessionStorage.setItem(SEEN, "1");
    } catch {} // storage blocked: treat as a first visit
    setRepeat(again);
    const root = document.documentElement;
    root.classList.add("welcome-lock");
    let alive = true;
    const started = performance.now();
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

    (async () => {
      const base: Promise<unknown>[] = [document.fonts?.ready];
      const images = [...document.images].map(imageLoaded);
      const routes = [...new Set([...document.querySelectorAll<HTMLAnchorElement>('a[href*="/projects/"]')].map((a) => a.getAttribute("href") ?? ""))]
        .filter(Boolean)
        .map((href) => Promise.resolve(router.prefetch(href)));
      let prev = 0;
      await settleAll([...base, ...images, ...routes], (d, n) => alive && setValue((prev = barValue(d, n, prev))), MAX_MS);
      if (!alive) return;
      setValue(1);
      // last tick fills, hold 200ms, then leave
      await wait(Math.max(200, (reduce ? 400 : again ? REPEAT_MS : MIN_MS) - (performance.now() - started)));
      if (!alive) return;
      setPhase("leaving");

      if (reduce) {
        root.classList.remove("welcome-lock");
        await wait(200);
        if (alive) setPhase("gone");
        return;
      }

      // seal flies to the nav logo (FLIP), panel lifts; the hero starts once the panel is 40% clear
      const s = seal.current;
      const mark = document.querySelector<HTMLElement>("[data-brand-mark]");
      if (s && mark) {
        const from = s.getBoundingClientRect();
        const to = mark.getBoundingClientRect();
        const dx = to.left + to.width / 2 - (from.left + from.width / 2);
        const dy = to.top + to.height / 2 - (from.top + from.height / 2);
        const k = to.width / from.width;
        s.animate(
          [{ transform: "translate(0,0) scale(1) rotate(-6deg)" }, { transform: `translate(${dx}px,${dy}px) scale(${k}) rotate(0deg)` }],
          { duration: 450, easing: EASE_IN_OUT, fill: "forwards" },
        ).finished.then(() => s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "forwards" }), () => {});
      }
      panel.current?.animate([{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }], { duration: 650, easing: EASE_IN_OUT, fill: "forwards" });
      kana.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, delay: 250, easing: "ease-out", fill: "forwards" });
      await wait(260);
      root.classList.remove("welcome-lock");
      await wait(450);
      if (alive) setPhase("gone");
    })();

    return () => {
      alive = false;
      root.classList.remove("welcome-lock");
    };
  }, [router]);

  if (phase === "gone") return null;
  const pct = Math.round(value * 100);
  const leaving = phase === "leaving";
  return (
    <>
      <noscript>
        <style>{".welcome{display:none!important}"}</style>
      </noscript>
      <div
        className="welcome fixed inset-0 z-[200] overflow-hidden"
        data-leaving={leaving ? "" : undefined}
        data-repeat={repeat ? "" : undefined}
        role="status"
        aria-label={`${loadingLabel} ${pct}%`}
      >
        <div ref={panel} className="welcome-panel absolute inset-0 bg-background" />
        <div
          ref={kana}
          aria-hidden
          className="welcome-kana pointer-events-none absolute left-1/2 top-[4.4vh] -translate-x-1/2 select-none whitespace-nowrap font-mincho text-[min(480px,62vw)] leading-none font-semibold text-[color-mix(in_oklab,var(--foreground)_9%,var(--background))]"
        >
          オム
        </div>
        <div className="relative flex h-full flex-col items-center justify-center px-6 pt-[2vh] text-center">
          <div
            ref={seal}
            aria-hidden
            className="welcome-seal grid size-24 place-items-center rounded-[19px] bg-chart-1 font-mincho text-[34px] font-semibold text-[#f2ede3]"
          >
            オム
          </div>
          <div className="welcome-fade flex flex-col items-center">
            <h1 lang={/[\u3040-\u30ff]/.test(text) ? "ja" : undefined} className="welcome-rise mt-11 font-mincho text-5xl leading-tight font-semibold text-foreground md:text-[64px]">{text}</h1>
            <p className="welcome-rise mt-1 font-geist text-base text-muted-foreground" style={{ animationDelay: "260ms" }}>
              {sub}
            </p>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              aria-label={loadingLabel}
              className="welcome-ticks mt-9 flex gap-2.5"
            >
              {Array.from({ length: TICKS }, (_, i) => (
                <span key={i} className="relative h-0.5 w-[22px] overflow-hidden rounded-[1px] bg-border">
                  <span
                    className="absolute inset-0 origin-left bg-chart-1 transition-transform duration-200 ease-out"
                    style={{ transform: `scaleX(${value >= (i + 1) / TICKS ? 1 : 0})` }}
                  />
                </span>
              ))}
            </div>
            <p aria-hidden className="welcome-ticks mt-4 font-geist-mono text-xs tabular-nums text-[var(--hero-3)]">
              {String(pct).padStart(3, "0")}%
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
