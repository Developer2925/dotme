"use client";

import { ThemeProvider, useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { navItem } from "./(app)/nav";
import { Icon } from "./icons";

/** Same stored preference as the public site; HeroUI reads both the `dark` class and `data-theme`. */
export function AdminTheme({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute={["class", "data-theme"]} defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
      {children}
    </ThemeProvider>
  );
}

const noop = () => () => {};

export function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();
  // the stored theme is only known in the browser: render the dark-theme label until hydrated, like the server did
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const dark = !hydrated || resolvedTheme !== "light";
  return (
    <button type="button" className={`${navItem} w-full`} onClick={() => setTheme(dark ? "light" : "dark")}>
      <Icon name={dark ? "sun" : "moon"} />
      {dark ? "Light theme" : "Dark theme"}
    </button>
  );
}
