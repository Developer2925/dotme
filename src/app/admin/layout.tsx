import type { Metadata } from "next";
import { SmoothScroll } from "@/components/smooth-scroll";
import "./admin.css";

// overlays scroll natively; the page itself scrolls through Lenis
const NATIVE_SCROLL = "[role=dialog],[role=listbox],[data-lenis-prevent]";

export const metadata: Metadata = { title: "Portfolio manager", robots: { index: false, follow: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" data-theme="dark" suppressHydrationWarning>
      <body className="min-h-svh bg-background text-foreground antialiased" suppressHydrationWarning>
        <SmoothScroll prevent={NATIVE_SCROLL} />
        {children}
      </body>
    </html>
  );
}
