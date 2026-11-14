"use client";

import { Button } from "@heroui/react";
import { ThemeProvider, useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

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
    <Button size="sm" variant="tertiary" fullWidth className="justify-start" onPress={() => setTheme(dark ? "light" : "dark")}>
      {dark ? "Light theme" : "Dark theme"}
    </Button>
  );
}
