"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { SECTIONS, type SectionId } from "../section-ids";
import { initialNavState, nextNavState } from "./scroll-state";
import { useActiveSection } from "./use-active-section";
import { PhoneQr } from "./phone-qr";
import logo from "@/assets/mark.png"; // same art as the favicon (Figma Logo/Avatar mark)

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const PILL_SPRING = { type: "spring", duration: 0.4, bounce: 0.15 } as const;

type Props = { locale: Locale; t: Dictionary["nav"]; toggles: Dictionary["toggles"]; devOrigin?: string | null };

export function Navbar({ locale, t, toggles, devOrigin }: Props) {
  const reduce = useReducedMotion();
  const scrolled = useActiveSection(SECTIONS);
  const [nav, setNav] = useState(initialNavState);
  const [open, setOpen] = useState(false);
  const { scrollY } = useScroll();
  const onHome = usePathname() === `/${locale}`;
  const active = onHome ? scrolled : ""; // no section is "current" on case-study pages
  const hrefFor = (id: string) => (onHome ? `#${id}` : `/${locale}#${id}`);
  const links = SECTIONS.filter((id) => id !== "home");

  useMotionValueEvent(scrollY, "change", (y) => setNav((prev) => nextNavState(prev, y)));

  // full-width bar: slides away while reading down, back on any scroll up (never while the menu is open)
  const hide = nav.hidden && !open && !reduce;

  return (
    <motion.header
      // .site-nav becomes its own view-transition layer only while a transition runs (globals.css), so the blur can see the page
      className={`site-nav fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-200 ${
        nav.compact ? "border-border bg-background/85 backdrop-blur-md" : "border-transparent bg-background"
      }`}
      initial={false}
      animate={{ transform: hide ? "translateY(-100%)" : "translateY(0%)" }}
      transition={{ duration: 0.25, ease: EASE_OUT }}
    >
      <div className="flex h-[72px] items-center justify-between px-5 lg:h-[83px] lg:px-[5.5%]">
        <a
          href={hrefFor("home")}
          aria-label={t.home}
          className="flex shrink-0 items-center gap-3 rounded-full transition-transform duration-150 ease-out active:scale-[0.97]"
        >
          <Image src={logo} alt="" width={32} height={32} className="size-8" priority data-brand-mark />
          <span className="font-geist text-base font-medium text-foreground">{t.name}</span>
        </a>

        {/* desktop */}
        <nav aria-label={t.primary} className="hidden xl:block">
          <ul className="flex items-center gap-8">
            {links.map((id) => (
              <li key={id}>
                <a
                  href={hrefFor(id)}
                  aria-current={active === id ? "location" : undefined}
                  className={`relative block py-2 text-sm transition-colors duration-200 ${
                    active === id ? "text-foreground" : "text-muted-foreground hover-fine:text-foreground"
                  }`}
                >
                  {t[id]}
                  {active === id && (
                    <motion.span
                      layoutId={reduce ? undefined : "nav-dot"}
                      transition={PILL_SPRING}
                      aria-hidden
                      className="absolute -bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-chart-1"
                    />
                  )}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-4 xl:flex">
          <div className="flex items-center gap-1">
            <ThemeToggle label={toggles.theme} />
            <PhoneQr label={toggles.phone} hint={toggles.phoneHint} reduce={!!reduce} devOrigin={devOrigin} />
          </div>
          <LocaleSwitch locale={locale} toggles={toggles} />
          <a
            href={hrefFor("contact")}
            className="whitespace-nowrap rounded-[10px] border px-[18px] py-2.5 text-base font-medium text-foreground transition-[transform,background-color] duration-150 ease-out hover-fine:bg-accent active:scale-[0.97]"
          >
            {t.cta}
          </a>
        </div>

        {/* phones and tablets: a menu with the sections, language and theme */}
        <MobileMenu open={open} setOpen={setOpen} active={active} t={t} reduce={!!reduce} hrefFor={hrefFor} links={links}>
          <LocaleSwitch locale={locale} toggles={toggles} />
          <ThemeToggle label={toggles.theme} />
        </MobileMenu>
      </div>
    </motion.header>
  );
}

const pressable =
  "grid h-9 min-w-9 shrink-0 place-items-center rounded-full px-2 text-sm text-muted-foreground transition-[transform,color] duration-150 ease-out active:scale-[0.97] hover-fine:text-foreground";

function LocaleSwitch({ locale, toggles }: { locale: Locale; toggles: Dictionary["toggles"] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [shown, setShown] = useState(locale); // moves the thumb at once; the route follows
  useEffect(() => setShown(locale), [locale]);
  const other: Locale = locale === "en" ? "ja" : "en";
  const href = pathname.replace(/^\/(en|ja)(?=\/|$)/, `/${other}`);
  const label = (on: boolean) =>
    `relative z-10 px-2.5 py-1 text-center text-xs font-medium transition-colors duration-200 ${on ? "text-foreground" : "text-muted-foreground"}`;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={shown === "ja"}
      aria-label={`${toggles.language}: ${toggles.languageLabel}`}
      onClick={() => {
        setShown(other);
        router.push(href);
      }}
      className="relative grid shrink-0 grid-cols-2 items-center rounded-lg border p-1 transition-transform duration-150 ease-out active:scale-[0.97]"
    >
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-md bg-accent transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
        style={{ transform: shown === "ja" ? "translateX(100%)" : "none" }}
      />
      <span className={`${label(shown === "en")} font-geist-mono`}>EN</span>
      <span className={label(shown === "ja")}>日本語</span>
    </button>
  );
}

const noop = () => () => {};
/** The stored theme is only known in the browser; before hydration finishes it reads as undefined, matching the server HTML. */
function useResolvedTheme() {
  const { resolvedTheme, setTheme } = useTheme();
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  return { resolvedTheme: hydrated ? resolvedTheme : undefined, setTheme };
}

function ThemeToggle({ label }: { label: string }) {
  const { resolvedTheme, setTheme } = useResolvedTheme();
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
  links: readonly SectionId[];
  /** Controls shown under the section links (language and theme). */
  children: React.ReactNode;
};

function MobileMenu({ open, setOpen, active, t, reduce, hrefFor, links, children }: MenuProps) {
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
    <nav aria-label={t.primary} className="relative xl:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-label={open ? t.close : t.menu}
        aria-expanded={open}
        aria-controls="mobile-nav"
        onClick={() => setOpen(!open)}
        className="relative block size-11 rounded-full border transition-[transform,border-color] duration-150 ease-out active:scale-[0.97] aria-expanded:border-chart-1"
      >
        <span
          aria-hidden
          className={`absolute left-[13px] top-[16px] h-[1.5px] w-4 bg-foreground transition-transform duration-200 ${open ? "translate-y-1 rotate-45" : ""}`}
        />
        <span
          aria-hidden
          className={`absolute left-[13px] top-[24px] h-[1.5px] w-4 bg-foreground transition-transform duration-200 ${open ? "-translate-y-1 -rotate-45" : ""}`}
        />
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
            className="absolute right-0 top-[calc(100%+0.5rem)] w-60 rounded-2xl border bg-popover p-2 shadow-[0_16px_40px_rgb(0_0_0/var(--shadow-opacity))]"
          >
            <ul>
              {links.map((id) => (
                <li key={id}>
                  <a
                    href={hrefFor(id)}
                    onClick={() => setOpen(false)}
                    aria-current={active === id ? "location" : undefined}
                    className={`block rounded-xl px-4 py-3 text-base ${
                      active === id ? "bg-accent text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {t[id]}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-center justify-between border-t px-2 pt-2">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
