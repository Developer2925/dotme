"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { shouldTransition } from "./should-transition";

type StartVT = (cb: () => Promise<void>) => unknown;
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

  const navigate = useCallback(
    (href: string) => {
      const start = (document as Document & { startViewTransition?: StartVT }).startViewTransition?.bind(document);
      if (!start || matchMedia("(prefers-reduced-motion: reduce)").matches) return router.push(href);
      start(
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

  return <NavigateCtx.Provider value={navigate}>{children}</NavigateCtx.Provider>;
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
