import { Details } from "@/components/details";
import type { ResolvedField } from "@/lib/content/resolve";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { Reveal } from "../reveal";
import { SectionHeading } from "../section-heading";

type Step = { id: string; title: string; text: string };
type Props = { t: Dictionary["about"]; title: string; alt: string; loop: Step[]; details?: ResolvedField[] };

const COLS = ["", "lg:grid-cols-1", "lg:grid-cols-2", "lg:grid-cols-3", "lg:grid-cols-4"];

export function About({ t, title, alt, loop, details }: Props) {
  const facts = [
    [t.basedLabel, t.based],
    [t.languagesLabel, t.languages],
    [t.degreeLabel, t.degree],
    [t.focusLabel, t.focus],
  ];
  return (
    <div className="px-5 py-24 md:px-10 lg:px-[5.5%] lg:py-32">
      <SectionHeading title={title} alt={alt} tagline={t.tagline} />

      <div className="mt-12 flex flex-col gap-12 lg:mt-16 lg:flex-row lg:gap-24">
        <div className="lg:w-[600px] lg:shrink-0">
          <Reveal>
            <p className="font-display text-[28px] leading-[1.15] font-semibold tracking-[-0.015em] text-foreground [font-variation-settings:'opsz'_14] md:text-[40px]">
              {t.lead}
            </p>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="mt-6 max-w-[560px] space-y-4 font-geist text-base leading-[1.6] text-muted-foreground md:text-lg">
              {/* blank lines in the body are paragraph breaks */}
              {t.body.split(/\n\s*\n/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </Reveal>
        </div>

        <dl className="min-w-0 flex-1 divide-y border-y font-geist">
          {facts.map(([label, value], i) => (
            <Reveal key={label} delay={0.05 * i} className="flex flex-col gap-1 py-5 sm:flex-row sm:gap-6">
              <dt className="text-sm text-[var(--hero-3)] sm:w-[120px] sm:shrink-0">{label}</dt>
              <dd className="text-base text-foreground">{value}</dd>
            </Reveal>
          ))}
        </dl>
      </div>

      {loop.length > 0 && (
        <ol className={`mt-16 grid font-geist lg:pt-2 ${COLS[loop.length]}`}>
          {loop.map((step, i) => {
            const last = i === loop.length - 1;
            return (
              <li key={step.id}>
                <Reveal delay={0.06 * i} className="grid h-full grid-cols-[10px_1fr] gap-x-4 lg:flex lg:flex-col lg:gap-2">
                  {/* marker: dot, then the line to the next step (down on phones, across on desktop) */}
                  <div className="flex flex-col items-center gap-2 pt-2 lg:flex-row lg:gap-3 lg:pt-0">
                    <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${last ? "bg-chart-1" : "bg-foreground"}`} />
                    {!last && <span aria-hidden className="w-px flex-1 bg-border lg:h-px lg:w-auto" />}
                  </div>
                  <div className={last ? "" : "pb-8 lg:pb-0"}>
                    <p className="text-lg font-medium text-foreground">{step.title}</p>
                    <p className="mt-1 max-w-[240px] text-sm leading-normal text-muted-foreground lg:mt-0">{step.text}</p>
                  </div>
                </Reveal>
              </li>
            );
          })}
        </ol>
      )}

      <Details fields={details} className="mt-12" />
    </div>
  );
}
