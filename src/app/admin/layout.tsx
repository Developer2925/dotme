import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = { title: "Portfolio manager", robots: { index: false, follow: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" data-theme="dark">
      <body className="min-h-svh bg-background text-foreground antialiased">{children}</body>
    </html>
  );
}
