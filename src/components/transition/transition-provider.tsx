"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { scrollInstant } from "../smooth-scroll";
import { hashTarget, shouldTransition } from "./should-transition";
import { markJump } from "./jump";

type StartVT = (cb: () => Promise<void>) => unknown;

/**
 * Starts a view transition and flags <html> for its duration. The flag names the navbar as its own layer (globals.css),
 * so it stays put while pages swap. It is not named the rest of the time: a view-transition-name makes an element a
 * backdrop root, and the navbar's backdrop-filter (the glass) would see nothing behind it.
 */
function runTransition(start: StartVT, update: () => Promise<void>) {
  const root = document.documentElement;
  root.dataset.vt = "";
  const vt = start(update) as { finished?: Promise<void> } | undefined;
  if (vt?.finished) vt.finished.finally(() => delete root.dataset.vt);
  else delete root.dataset.vt;
  return vt;
}
const NavigateCtx = createContext<(href: string) => void>(() => {});

/**
 * Page transitions with the View Transitions API: the browser snapshots the old page, we navigate,
 * and the snapshot is released once the new pathname has rendered. CSS in globals.css does the overlap.
 */
export function TransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const done = useRef<(() => void) | null>(null);

  useEffect(() => {
    done.current?.();
    done.current = null;
  }, [pathname]);

  // a reload starts from the top: no restored scroll position, no #section in the URL
  useEffect(() => {
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (nav?.type !== "reload") return;
    history.scrollRestoration = "manual";
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    scrollInstant(0);
    const again = () => {
      scrollInstant(0); // the browser may restore after load
      history.scrollRestoration = "auto"; // back/forward keep their position afterwards
    };
    if (document.readyState === "complete") {
      const t = setTimeout(again, 300);
      return () => clearTimeout(t);
    }
    addEventListener("load", again, { once: true });
    return () => removeEventListener("load", again);
  }, []);

  const navigate = useCallback(
    (href: string) => {
      const start = (document as Document & { startViewTransition?: StartVT }).startViewTransition?.bind(document);
      if (!start || matchMedia("(prefers-reduced-motion: reduce)").matches) return router.push(href);
      runTransition(
        start,
        () =>
          new Promise<void>((resolve) => {
            done.current = resolve;
            router.push(href);
            setTimeout(resolve, 2000); // never leave the page frozen if the route does not change
          }),
      );
    },
    [router],
  );

  // In-page #section links (navbar, hero, pet, back to top): jump straight to the section
  // instead of gliding past every section in between.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement)) return;
      const id = hashTarget(e, a.getAttribute("href") ?? "", location.href, a.getAttribute("target"));
      const el = id ? document.getElementById(id) : null;
      if (!el) return;
      e.preventDefault();
      jumpTo(el, id!);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return <NavigateCtx.Provider value={navigate}>{children}</NavigateCtx.Provider>;
}

/** In-page jump: lands on the section at once. A view transition here slid in a snapshot taken before the section's content had revealed, which read as a flicker. */
function jumpTo(el: HTMLElement, id: string) {
  markJump();
  scrollInstant(el);
  if (location.hash !== `#${id}`) history.pushState(null, "", `#${id}`);
}

export function TransitionLink({ onClick, href, target, ...rest }: React.ComponentProps<typeof Link>) {
  const navigate = useContext(NavigateCtx);
  return (
    <Link
      {...rest}
      href={href}
      target={target}
      onClick={(e) => {
        onClick?.(e);
        const url = typeof href === "string" ? href : (href.pathname ?? "/");
        if (shouldTransition(e, url, location.href, target ?? null)) {
          e.preventDefault();
          navigate(url);
        }
      }}
    />
  );
}
