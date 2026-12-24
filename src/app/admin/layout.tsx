import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SmoothScroll } from "@/components/smooth-scroll";
import "./admin.css";
import { AdminTheme } from "./theme";

// overlays scroll natively; the page itself scrolls through Lenis
const NATIVE_SCROLL = "[role=dialog],[role=listbox],[data-lenis-prevent]";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = { title: "Portfolio manager", robots: { index: false, follow: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geist.variable} ${geistMono.variable}`}>
      <body className="min-h-svh bg-background text-foreground antialiased" suppressHydrationWarning>
        <AdminTheme>
          <SmoothScroll prevent={NATIVE_SCROLL} nested />
          {children}
        </AdminTheme>
      </body>
    </html>
  );
}
