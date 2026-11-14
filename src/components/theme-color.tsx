"use client";

import { useTheme } from "next-themes";
import { useEffect } from "react";

/**
 * Keeps <meta name="theme-color"> equal to the page background, so mobile browser bars (Safari's toolbar, Chrome's
 * address bar) match the site. The theme is a class the visitor toggles, not the system setting, so a media-query
 * theme-color could not follow it.
 */
export function ThemeColor() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    // next frame: this effect runs before next-themes (its parent) has put the new theme class on <html>
    const id = requestAnimationFrame(() => {
      const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
      if (meta) meta.content = getComputedStyle(document.body).backgroundColor;
    });
    return () => cancelAnimationFrame(id);
  }, [resolvedTheme]);
  return null;
}
