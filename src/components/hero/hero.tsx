import Image from "next/image";
import { Details } from "@/components/details";
import type { ResolvedField } from "@/lib/content/resolve";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { Turntable } from "./turntable";
import { HeroWater } from "./water";

export type ChipData = { label: string };
export type SessionData = { prompt: string; steps: { id: string; verb: string; detail: string }[] };
export type NowData = { text: string; href: string } | null;

type Props = {
  t: Dictionary["hero"];
  chips: ChipData[];
  meta: string[];
  now: NowData;
  session: SessionData;
  sections: number;
  details?: ResolvedField[];
};

// chip spots as % of the avatar box, from the Figma frames (desktop 5:41, mobile 21:98); mobile shows two
const SPOTS = [
  "left-[6%] top-[-4.5%] lg:left-[76%] lg:top-[-5%]",
  "left-[66.75%] top-[7.5%] lg:left-[3.5%] lg:top-[-3.5%]",
  "hidden lg:flex lg:left-[-7.4%] lg:top-[46.5%]",
];

/**
 * Home hero (Figma "Home redesign — Sumi & Shu"): headline left, the 3D avatar turntable on the shu disc in the
 * middle (disc, ring and オム are drawn by HeroWater around [data-water-anchor]), lead + actions + meta right,
 * the example session card overlapping bottom-left. On phones it stacks: copy, actions, then the avatar.
 */
export function Hero({ t, chips, meta, now, session, sections, details }: Props) {
  const ctaBase =
    "inline-flex h-12 items-center justify-center rounded-[10px] px-6 text-[15px] font-medium transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--chart-1)] lg:text-base";
  return (
    <div className="hero-sumi relative font-geist">
      <HeroWater />
      <div className="relative mx-auto flex min-h-svh max-w-[1440px] flex-col px-5 pb-0 pt-24 lg:block lg:h-svh lg:min-h-[760px] lg:p-0">
        {/* headline */}
        <h1 className="max-w-[311px] font-display text-[38px] font-semibold leading-[1.04] tracking-[-0.03em] text-balance [font-variation-settings:'opsz'_14] lg:absolute lg:left-[5.5%] lg:top-[calc(84px+(100%-84px)*0.218)] lg:max-w-[min(330px,24vw)] lg:text-[clamp(44px,4.2vw,60px)] lg:leading-none">
          {t.greeting}
        </h1>

        {/* lead, actions, meta */}
        <div className="mt-7 lg:absolute lg:right-[5.5%] lg:top-[calc(84px+(100%-84px)*0.278)] lg:mt-0 lg:w-[min(330px,24vw)]">
          <p className="text-[15px] leading-[1.55] text-[var(--hero-2)] lg:text-[17px] lg:leading-[1.5]">{t.role}</p>
          <Details fields={details} className="mt-6" />
          <div className="mt-6 grid grid-cols-2 gap-3 lg:mt-8 lg:flex">
            <a href="#projects" className={`${ctaBase} bg-foreground text-background hover-fine:bg-[var(--hero-cta-hover)]`}>
              {t.ctaWork}
            </a>
            <a href="#contact" className={`${ctaBase} border border-border text-foreground hover-fine:border-[var(--hero-3)]`}>
              {t.ctaContact}
            </a>
          </div>
          {meta.length > 0 && (
            <ul className="mt-12 hidden flex-col gap-2 text-sm text-[var(--hero-3)] lg:flex">
              {meta.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          )}
        </div>

        {/* avatar stage: the water scene centres the disc on this box */}
        <div
          data-water-anchor
          className="relative mx-auto mt-20 aspect-square w-[min(400px,calc(100%+10px))] lg:absolute lg:bottom-0 lg:left-1/2 lg:mt-0 lg:h-[min(calc((100%-84px)*0.755),47vw)] lg:w-auto lg:-translate-x-1/2"
        >
          <div className="absolute inset-0">
            <Turntable alt={t.avatarAlt} t={t} />
            {chips.slice(0, SPOTS.length).map((c, i) => (
              <span
                key={c.label}
                aria-hidden
                className={`group pointer-events-auto absolute z-20 flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-card py-1.5 pl-2.5 pr-3 font-geist-mono text-[11px] text-[var(--hero-2)] shadow-[0_8px_24px_rgb(0_0_0/var(--hero-shadow))] transition-transform duration-150 ease-out hover-fine:-translate-y-0.5 lg:gap-2 lg:py-2 lg:pl-3 lg:pr-3.5 lg:text-[13px] ${SPOTS[i]}`}
              >
                <span className="size-[5px] rounded-full bg-[var(--kin)] transition-colors duration-150 group-hover:bg-[var(--chart-1)] lg:size-1.5" />
                {c.label}
              </span>
            ))}
            <Image
              src="/avatar3d/shiba3d.webp"
              alt={t.shibaAlt}
              width={720}
              height={720}
              sizes="(min-width: 1024px) 300px, 170px"
              draggable={false}
              className="pointer-events-auto absolute left-[60.5%] top-[55%] z-10 w-[42.5%] origin-bottom select-none transition-transform duration-200 ease-out hover-fine:-rotate-6 lg:left-[61.8%] lg:top-[57.6%] lg:w-[44%]"
            />
          </div>
        </div>

        {/* example session card */}
        {session.steps.length > 0 && (
          <figure className="group absolute bottom-[8%] left-[10.4%] z-30 hidden w-[min(440px,31vw)] rounded-2xl border border-border bg-card p-6 font-geist-mono shadow-[0_24px_48px_-8px_rgb(0_0_0/var(--hero-shadow-lg))] transition-[transform,box-shadow,border-color] duration-200 ease-out hover-fine:-translate-y-1 hover-fine:border-[color-mix(in_oklab,var(--chart-1)_45%,var(--border))] hover-fine:shadow-[0_36px_64px_-8px_rgb(0_0_0/var(--hero-shadow-lg))] lg:block">
            <figcaption className="flex items-center justify-between text-xs text-[var(--hero-3)]">
              {t.sessionLabel}
              <span aria-hidden className="grid size-8 place-items-center rounded-md bg-[var(--chart-1)] font-serif text-[13px] font-semibold text-[#0e0e0c] transition-transform duration-200 ease-out group-hover:-rotate-6 group-hover:scale-105 motion-reduce:transition-none">
                {t.sessionDone}
              </span>
            </figcaption>
            {session.prompt && <p className="mt-3 text-sm font-medium text-foreground">&gt; {session.prompt}</p>}
            <ol className="mt-3 space-y-3 text-[13px]">
              {session.steps.map((s) => (
                <li key={s.id} className="flex gap-4">
                  <span className="w-8 shrink-0 text-[var(--chart-1)]">{s.verb}</span>
                  <span className="truncate text-[var(--hero-2)]">{s.detail}</span>
                </li>
              ))}
            </ol>
          </figure>
        )}

        {/* bottom rail */}
        <p aria-hidden className="absolute bottom-12 left-[5.5%] hidden whitespace-pre font-geist-mono text-xs text-[var(--hero-3)] lg:block">
          {`↓  ${t.scroll} · 01 / ${String(sections).padStart(2, "0")}`}
        </p>
        {now && (
          <a
            href={now.href}
            className="group absolute bottom-12 right-[5.5%] hidden items-center gap-2 font-geist-mono text-xs text-[var(--hero-3)] transition-colors duration-150 hover-fine:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--chart-1)] lg:flex"
          >
            {t.nowBuilding} · {now.text}
            <span aria-hidden className="ml-2 transition-transform duration-150 ease-out group-hover:translate-x-0.5">→</span>
          </a>
        )}
      </div>
    </div>
  );
}
