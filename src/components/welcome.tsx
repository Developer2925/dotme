"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { barValue, imageLoaded, settleAll } from "./preload";

type Props = { text: string; loadingLabel: string };

const MIN_MS = 1400; // long enough to read the greeting, short enough not to feel like a wait
const MAX_MS = 8000; // a slow asset never holds the page
// the screen belongs to a page load: a language switch remounts the layout in the same document and must not show it again
let shown = false;

/**
 * Welcome screen on every full page load. It covers the page while the fonts, the project carousel code, every image
 * (lazy ones included) and the case-study routes are fetched, so the rest of the visit does not wait on them.
 * Server-rendered visible, so the page never flashes underneath; hidden by a noscript rule if scripts are off.
 */
export function Welcome({ text, loadingLabel }: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<"loading" | "leaving" | "gone">(shown ? "gone" : "loading");
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (shown) return;
    shown = true;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;
    root.classList.add("welcome-lock");
    let alive = true;
    const started = performance.now();

    (async () => {
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      const base: Promise<unknown>[] = [document.fonts?.ready, import("./ui/project-orbit-carousel")];
      // the carousel mounts its images once idle: give it a moment so they are part of what is waited for
      for (let i = 0; i < 25 && !document.querySelector(".dsh-root"); i++) await wait(100);
      const images = [...document.images].map(imageLoaded);
      const routes = [...new Set([...document.querySelectorAll<HTMLAnchorElement>('a[href*="/projects/"]')].map((a) => a.getAttribute("href") ?? ""))]
        .filter(Boolean)
        .map((href) => Promise.resolve(router.prefetch(href)));
      let prev = 0;
      await settleAll([...base, ...images, ...routes], (d, n) => alive && setValue((prev = barValue(d, n, prev))), MAX_MS);
      if (!alive) return;
      setValue(1);
      await wait(Math.max(reduce ? 200 : 350, (reduce ? 400 : MIN_MS) - (performance.now() - started)));
      if (!alive) return;
      setPhase("leaving");
      root.classList.remove("welcome-lock");
      await wait(reduce ? 0 : 650);
      if (alive) setPhase("gone");
    })();

    return () => {
      alive = false;
      root.classList.remove("welcome-lock");
    };
  }, [router]);

  if (phase === "gone") return null;
  const pct = Math.round(value * 100);
  return (
    <>
      <noscript>
        <style>{".welcome{display:none!important}"}</style>
      </noscript>
      <div
        className="welcome fixed inset-0 z-[200] grid place-items-center bg-background px-6"
        data-leaving={phase === "leaving" ? "" : undefined}
        role="status"
        aria-label={`${loadingLabel} ${pct}%`}
      >
        <div className="welcome-body flex w-full max-w-xs flex-col items-center text-center">
          <h1 className="welcome-rise font-serif text-5xl leading-tight tracking-tight md:text-6xl">{text}</h1>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label={loadingLabel}
            className="welcome-rise mt-10 h-[2px] w-40 overflow-hidden rounded-full bg-border"
            style={{ animationDelay: "150ms" }}
          >
            <div className="h-full origin-left rounded-full bg-coral transition-transform duration-300 ease-out" style={{ transform: `scaleX(${value})` }} />
          </div>
        </div>
      </div>
    </>
  );
}
