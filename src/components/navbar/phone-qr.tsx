"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import logo from "@/assets/logo.webp";
import { QrCode } from "./qr-code";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const pressable =
  "grid h-9 min-w-9 shrink-0 place-items-center rounded-full px-2 text-sm text-muted-foreground transition-[transform,color] duration-150 ease-out active:scale-[0.97] hover-fine:text-foreground";

/** Desktop only: a phone button that shows a QR code of the current page, to open it on a phone. */
export function PhoneQr({ label, hint, reduce, devOrigin }: { label: string; hint: string; reduce: boolean; devOrigin?: string | null }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !buttonRef.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div className="relative hidden shrink-0 md:block">
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls="phone-qr"
        onClick={() => {
          // the page as it is now, without the #section: the phone opens it from the top.
          // On localhost (next dev) the phone cannot reach that name, so the machine's LAN address is used instead.
          const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
          setUrl((local && devOrigin ? devOrigin : location.origin) + location.pathname);
          setOpen(!open);
        }}
        className={pressable}
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
          <path d="M11 18.5h2" />
        </svg>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={panelRef}
            id="phone-qr"
            role="dialog"
            aria-label={label}
            style={{ transformOrigin: "top right" }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, transform: "translateY(-6px) scale(0.96)" }}
            animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, transform: "translateY(-4px) scale(0.98)", transition: { duration: 0.12 } }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="absolute right-0 top-[calc(100%+0.75rem)] w-64 rounded-2xl border bg-popover p-4 shadow-xl"
          >
            <div className="size-56 overflow-hidden rounded-xl">
              <QrCode text={url} logo={logo.src} label={`${label}: ${url}`} />
            </div>
            <p className="mt-3 text-sm">{hint}</p>
            <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground" title={url}>
              {url}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
