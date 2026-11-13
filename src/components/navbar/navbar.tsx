"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { useEffect, useRef, useState, useTransition } from "react";
import { LiquidNavbar, type LiquidNavItem } from "@/components/ui/liquid-glass-navbar";
import { GlassFilter } from "./glass-filter";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { SECTIONS } from "../section-ids";
import { initialNavState, nextNavState } from "./scroll-state";
import { useActiveSection } from "./use-active-section";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

type Props = { locale: Locale; t: Dictionary["nav"]; toggles: Dictionary["toggles"] };

export function Navbar({ locale, t, toggles }: Props) {
  const reduce = useReducedMotion();
  const scrolled = useActiveSection(SECTIONS);
  const [nav, setNav] = useState(initialNavState);
  const [open, setOpen] = useState(false);
  const { scrollY } = useScroll();
  const navRef = useRef<HTMLDivElement>(null);
  const onHome = usePathname() === `/${locale}`;
  const active = onHome ? scrolled : ""; // no section is "current" on case-study pages
  const hrefFor = (id: string) => (onHome ? `#${id}` : `/${locale}#${id}`);
  const tone = useTone();
  const items = SECTIONS.map((id) => ({ label: t[id], href: hrefFor(id), fx: "none" as const }));
  const activeIndex = (SECTIONS as readonly string[]).indexOf(active); // -1 on case-study pages: no drop

  useMotionValueEvent(scrollY, "change", (y) => setNav((prev) => nextNavState(prev, y)));

  // the bar stays fixed in view; it only shrinks slightly once the page is scrolled
  const transform = reduce ? "none" : `scale(${nav.compact ? 0.94 : 1})`;

  return (
    <motion.header
      // .site-nav becomes its own view-transition layer only while a transition runs (globals.css), so the glass can see the page
      className="site-nav fixed inset-x-0 top-4 z-50 flex items-center justify-center gap-2 px-4"
      initial={false}
      animate={{ transform }}
      transition={{ duration: 0.25, ease: EASE_OUT }}
    >
      <div className="hidden md:block">
        <LiquidNavbar items={items} active={activeIndex} tone={tone} label={t.primary} />
      </div>
      <div className="hidden items-center gap-2 md:flex">
        <LanguagePill locale={locale} toggles={toggles} />
        <ThemePill toggles={toggles} />
      </div>
      <GlassFilter target={navRef} id="lg-nav" />
      {/* phones: the compact glass pill with the switch, theme button and menu */}
      <div ref={navRef} className="liquid-glass relative flex items-center gap-1 rounded-full p-1.5 md:hidden">
        <LocaleSwitch locale={locale} toggles={toggles} />
        <ThemeToggle label={toggles.theme} />
        <MobileMenu open={open} setOpen={setOpen} active={active} t={t} reduce={!!reduce} hrefFor={hrefFor} />
      </div>
    </motion.header>
  );
}

const pressable =
  "grid h-9 min-w-9 place-items-center rounded-full px-2 text-sm text-foreground/70 transition-[transform,color] duration-150 ease-out active:scale-[0.97] hover-fine:text-foreground";

function LocaleSwitch({ locale, toggles }: { locale: Locale; toggles: Dictionary["toggles"] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [shown, setShown] = useState(locale); // moves the thumb at once; the route follows
  const [pending, start] = useTransition(); // true until the other language has rendered
  useEffect(() => setShown(locale), [locale]);
  const other: Locale = locale === "en" ? "ja" : "en";
  const href = pathname.replace(/^\/(en|ja)(?=\/|$)/, `/${other}`);
  const label = (on: boolean) => `relative z-10 px-3 text-center transition-colors duration-200 ${on ? "text-background" : "text-foreground/70"}`;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={shown === "ja"}
      aria-busy={pending}
      disabled={pending}
      aria-label={`${toggles.language}: ${toggles.languageLabel}`}
      onClick={() => {
        setShown(other);
        start(() => router.push(href));
      }}
      className="relative grid h-9 grid-cols-2 items-center rounded-full bg-foreground/10 p-0.5 text-xs font-medium transition-transform duration-150 ease-out active:scale-[0.97]"
    >
      <span
        aria-hidden
        className="absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.3)] transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
        style={{ transform: shown === "ja" ? "translateX(100%)" : "none" }}
      />
      <span className={`${label(shown === "en")} grid place-items-center`}>{pending && shown === "en" ? <Spinner /> : "EN"}</span>
      <span className={`${label(shown === "ja")} grid place-items-center`}>{pending && shown === "ja" ? <Spinner /> : "JP"}</span>
    </button>
  );
}

/** Desktop language selector in the navbar's water style: two items, the drop sits on the current language. */
function LanguagePill({ locale, toggles }: { locale: Locale; toggles: Dictionary["toggles"] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [shown, setShown] = useState<Locale>(locale); // the drop moves at once; the route follows
  const [pending, start] = useTransition();
  useEffect(() => setShown(locale), [locale]);
  const items: LiquidNavItem[] = [
    { label: "EN", fx: "none", icon: pending && shown === "en" ? <Spinner /> : undefined },
    { label: "JP", fx: "none", icon: pending && shown === "ja" ? <Spinner /> : undefined },
  ];
  return (
    <LiquidNavbar
      items={items}
      active={shown === "en" ? 0 : 1}
      tone={useTone()}
      compact={false}
      label={toggles.languageName}
      onChange={(i) => {
        const next: Locale = i === 0 ? "en" : "ja";
        setShown(next);
        start(() => router.push(pathname.replace(/^\/(en|ja)(?=\/|$)/, `/${next}`)));
      }}
    />
  );
}

/** Shown on the chosen language while the other-language page loads. */
function Spinner() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" className="animate-spin motion-reduce:animate-none" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <path d="M12 3a9 9 0 1 0 9 9" />
    </svg>
  );
}

const SUN = (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
const MOON = (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
);

/** Desktop theme selector in the same style: sun and moon, the drop sits on the current theme. */
function ThemePill({ toggles }: { toggles: Dictionary["toggles"] }) {
  const { resolvedTheme, setTheme } = useTheme();
  const items: LiquidNavItem[] = [
    { label: toggles.light, icon: SUN, fx: "spin" },
    { label: toggles.dark, icon: MOON, fx: "pop" },
  ];
  return (
    <LiquidNavbar
      items={items}
      active={resolvedTheme === "light" ? 0 : 1}
      tone={useTone()}
      compact
      label={toggles.theme}
      onChange={(i) => setTheme(i === 0 ? "light" : "dark")}
    />
  );
}

/** Water tone follows the theme; dark until mounted so server and client markup match. */
function useTone() {
  return useTheme().resolvedTheme === "light" ? "light" : "dark";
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
    <nav aria-label={t.primary} className="md:hidden">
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
            className="liquid-glass liquid-glass-opaque absolute right-0 top-[calc(100%+0.5rem)] w-56 rounded-2xl p-2"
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
    </nav>
  );
}
