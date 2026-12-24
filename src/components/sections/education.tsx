import { Details } from "@/components/details";
import type { ResolvedField } from "@/lib/content/resolve";
import { Reveal } from "../reveal";
import { SectionHeading } from "../section-heading";

export type StepItem = { school: string; degree: string; period: string; note: string; details?: ResolvedField[] };

type Props = { steps: StepItem[]; title: string; alt: string; tagline: string; details?: ResolvedField[] };

/** Steps side by side, newest first; the newest one carries the shu rule. */
export function Education({ steps, title, alt, tagline, details }: Props) {
  return (
    <div className="px-5 py-24 md:px-10 lg:px-[5.5%] lg:py-32">
      <SectionHeading title={title} alt={alt} tagline={tagline} />
      <ol className="mt-16 grid gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <li key={`${s.school}-${s.period}`}>
            <Reveal delay={i * 0.08} className={`flex flex-col gap-3 pt-6 ${i === 0 ? "border-t-2 border-chart-1" : "border-t"}`}>
              <p className="font-geist-mono text-[13px] text-[var(--hero-3)]">{s.period}</p>
              <h3 className="text-xl font-medium leading-[1.3] text-foreground [overflow-wrap:anywhere]">{s.degree}</h3>
              <p className="text-[15px] leading-[1.5] text-muted-foreground [overflow-wrap:anywhere]">{s.school}</p>
              {s.note && <p className="text-sm text-[var(--hero-3)] [overflow-wrap:anywhere]">{s.note}</p>}
              <Details fields={s.details} />
            </Reveal>
          </li>
        ))}
      </ol>
      <Details fields={details} className="mt-14" />
    </div>
  );
}
