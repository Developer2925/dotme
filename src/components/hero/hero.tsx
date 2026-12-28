import Image from "next/image";
import { Details } from "@/components/details";
import { IconGlyph } from "@/components/icon-glyph";
import type { Glyph } from "@/lib/content/icons";
import type { ResolvedField } from "@/lib/content/resolve";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { Turntable } from "./turntable";
import { HeroWater } from "./water";

export type ChipData = { id: string; icon: Glyph };
export type NowData = { text: string; href: string } | null;

type Props = {
  t: Dictionary["hero"];
  chips: ChipData[];
  meta: string[];
  now: NowData;
  sections: number;
  details?: ResolvedField[];
};

// logo centres as % of the avatar box: [desktop x, y, phone x, y]. They alternate left/right so any count up to
// six stays balanced, and keep clear of the headline, the lead column and the "drag to turn" label above the disc
const SPOTS: [number, number, number, number][] = [
  [-4, 20, 18.9, 0],
  [92, -10, 81.1, 0],
  [-8, 40, 6.2, 21],
  [68, -30, 93.8, 21],
  [0, 58, 14, 43.5],
  [32, -30, 86, 43.5],
];

/**
 * Home hero (Figma "Home redesign — Sumi & Shu"): headline left, the 3D avatar turntable on the shu disc in the
 * middle (disc, ring and オム are drawn by HeroWater around [data-water-anchor]), lead + actions + meta right.
 * On phones it stacks: copy, actions, then the avatar.
 */
export function Hero({ t, chips, meta, now, sections, details }: Props) {
  const ctaBase =
    "inline-flex h-12 items-center justify-center rounded-[10px] px-6 text-[15px] font-medium transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--chart-1)] lg:text-base";
  return (
    <div className="hero-sumi relative font-geist">
      <HeroWater />
      <div className="relative mx-auto flex min-h-svh max-w-[1440px] flex-col px-5 pb-0 pt-24 lg:block lg:h-svh lg:min-h-[760px] lg:p-0">
        {/* headline */}
        <h1 className="whitespace-pre-line font-display text-[38px] font-semibold leading-[1.04] tracking-[-0.03em] text-balance [font-variation-settings:'opsz'_14] lg:absolute lg:left-[5.5%] lg:top-[calc(84px+(100%-84px)*0.218)] lg:max-w-[min(440px,32vw)] lg:text-[clamp(44px,4.2vw,60px)] lg:leading-none">
          {t.greeting}
        </h1>

        {/* lead, actions, meta */}
        <div className="mt-7 md:max-w-[440px] lg:absolute lg:right-[5.5%] lg:top-[calc(84px+(100%-84px)*0.278)] lg:mt-0 lg:w-[min(330px,24vw)] lg:max-w-none">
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
          className="relative mx-auto mt-20 aspect-square w-[min(400px,calc(100%+10px))] md:mt-24 md:w-[520px] lg:absolute lg:bottom-0 lg:left-1/2 lg:mt-0 lg:h-[min(calc((100%-84px)*0.755),47vw)] lg:w-auto lg:-translate-x-1/2"
        >
          <div className="absolute inset-0">
            <Turntable alt={t.avatarAlt} t={t} />
            {chips.slice(0, SPOTS.length).map((c, i) => {
              const [x, y, mx, my] = SPOTS[i];
              const pos = { "--x": `${x}%`, "--y": `${y}%`, "--mx": `${mx}%`, "--my": `${my}%` } as React.CSSProperties;
              return (
                <span
                  key={c.id}
                  aria-hidden
                  style={pos}
                  className="pointer-events-auto absolute left-[var(--mx)] top-[var(--my)] z-20 -ml-3 -mt-3 lg:left-[var(--x)] lg:top-[var(--y)] text-[var(--hero-2)] transition-transform duration-150 ease-out hover-fine:-translate-y-0.5 lg:-ml-3.5 lg:-mt-3.5"
                >
                  <IconGlyph icon={c.icon} className="block size-6 lg:size-7" />
                </span>
              );
            })}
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
