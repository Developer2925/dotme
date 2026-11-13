"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { initialNavState, nextNavState } from "./scroll-state";
import { useActiveSection } from "./use-active-section";

const SECTIONS = ["home", "about", "projects", "skills", "experience", "education", "contact"] as const;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const PILL_SPRING = { type: "spring", duration: 0.4, bounce: 0.15 } as const;

type Props = { locale: Locale; t: Dictionary["nav"]; toggles: Dictionary["toggles"] };

export function Navbar({ locale, t, toggles }: Props) {
  const reduce = useReducedMotion();
  const scrolled = useActiveSection(SECTIONS);
  const [nav, setNav] = useState(initialNavState);
  const [open, setOpen] = useState(false);
  const { scrollY } = useScroll();
  const onHome = usePathname() === `/${locale}`;
  const active = onHome ? scrolled : ""; // no section is "current" on case-study pages
  const hrefFor = (id: string) => (onHome ? `#${id}` : `/${locale}#${id}`);

  useMotionValueEvent(scrollY, "change", (y) => setNav((prev) => nextNavState(prev, y)));

  const hidden = nav.hidden && !open;
  const transform = reduce
    ? "none"
    : `translateY(${hidden ? "-150%" : "0%"}) scale(${nav.compact ? 0.94 : 1})`;

  return (
    <motion.header
      className="fixed inset-x-0 top-4 z-50 flex justify-center px-4"
      // own view-transition layer: the bar stays put while pages swap underneath
      style={{ viewTransitionName: "site-nav" }}
      initial={false}
      animate={{ transform }}
      transition={{ duration: 0.25, ease: EASE_OUT }}
    >
      <nav
        aria-label={t.primary}
        className="relative flex items-center gap-1 rounded-full border bg-card/70 p-1.5 shadow-[0_6px_24px_rgb(0_0_0/var(--shadow-opacity))] backdrop-blur-md"
      >
        <ul className="hidden items-center md:flex">
          {SECTIONS.map((id) => (
            <li key={id} className="relative">
              {active === id && (
                <motion.span
                  layoutId={reduce ? undefined : "nav-pill"}
                  transition={PILL_SPRING}
                  className="absolute inset-0 rounded-full bg-foreground"
                />
              )}
              <a
                href={hrefFor(id)}
                aria-current={active === id ? "location" : undefined}
                className={`relative z-10 block rounded-full px-4 py-2 text-sm transition-colors duration-200 ${
                  active === id ? "text-background" : "text-muted-foreground hover-fine:text-foreground"
                }`}
              >
                {t[id]}
              </a>
            </li>
          ))}
        </ul>

        <span className="mx-1 hidden h-5 w-px bg-border md:block" aria-hidden />
        <LocaleSwitch locale={locale} toggles={toggles} />
        <ThemeToggle label={toggles.theme} />
        <MobileMenu open={open} setOpen={setOpen} active={active} t={t} reduce={!!reduce} hrefFor={hrefFor} />
      </nav>
    </motion.header>
  );
}

const pressable =
  "grid h-9 min-w-9 place-items-center rounded-full px-2 text-sm text-muted-foreground transition-[transform,color] duration-150 ease-out active:scale-[0.97] hover-fine:text-foreground";

function LocaleSwitch({ locale, toggles }: { locale: Locale; toggles: Dictionary["toggles"] }) {
  const pathname = usePathname();
  const other: Locale = locale === "en" ? "ja" : "en";
  const href = pathname.replace(/^\/(en|ja)(?=\/|$)/, `/${other}`);
  return (
    <Link href={href} hrefLang={other} aria-label={toggles.languageLabel} className={`${pressable} font-mono`}>
      {toggles.language}
    </Link>
  );
}

function ThemeToggle({ label }: { label: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className={pressable}
    >
      {/* CSS picks the icon, so server and client markup match (no hydration flash) */}
      <svg viewBox="0 0 24 24" className="hidden size-4 dark:block" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      <svg viewBox="0 0 24 24" className="size-4 dark:hidden" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    </button>
  );
}

type MenuProps = {
  hrefFor: (id: string) => string;
  open: boolean;
  setOpen: (v: boolean) => void;
  active: string;
  t: Dictionary["nav"];
  reduce: boolean;
};

function MobileMenu({ open, setOpen, active, t, reduce, hrefFor }: MenuProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    sheetRef.current?.querySelector("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!sheetRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open, setOpen]);

  return (
    <div className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-label={open ? t.close : t.menu}
        aria-expanded={open}
        aria-controls="mobile-nav"
        onClick={() => setOpen(!open)}
        className={pressable}
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={sheetRef}
            id="mobile-nav"
            style={{ transformOrigin: "top right" }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, transform: "translateY(-6px) scale(0.96)" }}
            animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, transform: "translateY(-4px) scale(0.98)", transition: { duration: 0.12 } }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="absolute right-0 top-[calc(100%+0.5rem)] w-56 rounded-2xl border bg-popover p-2 shadow-xl"
          >
            <ul>
              {SECTIONS.map((id) => (
                <li key={id}>
                  <a
                    href={hrefFor(id)}
                    onClick={() => setOpen(false)}
                    aria-current={active === id ? "location" : undefined}
                    className={`block rounded-xl px-4 py-3 text-base ${
                      active === id ? "bg-foreground text-background" : "text-foreground"
                    }`}
                  >
                    {t[id]}
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
