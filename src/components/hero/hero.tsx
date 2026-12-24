import { Details } from "@/components/details";
import type { ResolvedField } from "@/lib/content/resolve";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { Avatar, type ChipData } from "./avatar";
import { HeroWater } from "./water";

export function Hero({ t, chips, details }: { t: Dictionary["hero"]; chips: ChipData[]; details?: ResolvedField[] }) {
  return (
    <div className="relative">
      <HeroWater />
      <div className="relative mx-auto grid min-h-svh max-w-7xl items-center gap-10 px-6 pb-16 pt-28 md:grid-cols-[1.1fr_1fr] md:px-12">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-coral">{t.eyebrow}</p>
          <h1 className="mt-5 font-serif text-5xl leading-[1.05] tracking-tight md:text-7xl">{t.greeting}</h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground">{t.role}</p>
          <Details fields={details} className="mt-8 max-w-lg" />
          <div className="mt-10 flex flex-wrap gap-3">
            <a
              href="#projects"
              className="rounded-full bg-foreground px-6 py-3 text-sm text-background transition-transform duration-150 ease-out active:scale-[0.97]"
            >
              {t.ctaWork}
            </a>
            <a
              href="#contact"
              className="rounded-full border px-6 py-3 text-sm transition-[transform,border-color] duration-150 ease-out active:scale-[0.97] hover-fine:border-foreground"
            >
              {t.ctaContact}
            </a>
          </div>
        </div>
        <div className="flex justify-center">
          <Avatar alt={t.avatarAlt} chips={chips} />
        </div>
      </div>
    </div>
  );
}
