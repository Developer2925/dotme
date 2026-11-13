"use client";

import { useEffect, useState } from "react";

/** false until the page has finished loading and the browser is idle: for assets that must not compete with the first paint. */
export function useIdleReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const run = () => !cancelled && setReady(true);
    const go = () => ("requestIdleCallback" in window ? requestIdleCallback(run, { timeout: 3000 }) : setTimeout(run, 1500));
    if (document.readyState === "complete") go();
    else addEventListener("load", go, { once: true });
    return () => {
      cancelled = true;
      removeEventListener("load", go);
    };
  }, []);
  return ready;
}
