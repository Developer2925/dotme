"use client";

import { MotionConfig } from "motion/react";
import { ThemeProvider as NextThemes } from "next-themes";
import { ThemeColor } from "./theme-color";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemes attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
      {/* reducedMotion="user": Motion drops transform animations when the OS asks for less motion */}
      <ThemeColor />
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </NextThemes>
  );
}
