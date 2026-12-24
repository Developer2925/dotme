import { Details } from "@/components/details";
import type { ResolvedField } from "@/lib/content/resolve";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { Reveal } from "../reveal";
import { SectionHeading } from "../section-heading";

export function About({ t, title, details }: { t: Dictionary["about"]; title: string; details?: ResolvedField[] }) {
  const facts = [
    [t.basedLabel, t.based],
    [t.languagesLabel, t.languages],
    [t.degreeLabel, t.degree],
    [t.focusLabel, t.focus],
  ];
  return (
    <div className="mx-auto max-w-7xl px-6 py-28 md:px-12 md:py-36">
      <SectionHeading index="01" title={title} />
      <div className="mt-14 grid gap-14 md:grid-cols-[1.4fr_1fr]">
        <div>
          <Reveal>
            <p className="font-serif text-3xl leading-snug tracking-tight md:text-5xl">{t.lead}</p>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="mt-8 max-w-2xl space-y-4 text-lg leading-relaxed text-muted-foreground">
              {/* blank lines in the body are paragraph breaks */}
              {t.body.split(/\n\s*\n/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </Reveal>
        </div>
        <dl className="divide-y border-y">
          {facts.map(([label, value], i) => (
            <Reveal key={label} delay={0.05 * i} className="grid grid-cols-[7rem_1fr] gap-4 py-5">
              <dt className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{label}</dt>
              <dd className="text-sm">{value}</dd>
            </Reveal>
          ))}
        </dl>
        <Details fields={details} className="md:col-span-2" />
      </div>
    </div>
  );
}
