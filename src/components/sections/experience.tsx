import { Details } from "@/components/details";
import type { ResolvedField } from "@/lib/content/resolve";
import { Reveal } from "../reveal";
import { SectionHeading } from "../section-heading";

export type RoleItem = { company: string; title: string; period: string; place: string; points: string[]; details?: ResolvedField[] };

type Props = { roles: RoleItem[]; title: string; alt: string; tagline: string; details?: ResolvedField[] };

/** Hairline rows, newest first; the current role (the first) gets the shu dot and a brighter date. */
export function Experience({ roles, title, alt, tagline, details }: Props) {
  return (
    <div className="px-5 py-24 md:px-10 lg:px-[5.5%] lg:py-32">
      <SectionHeading title={title} alt={alt} tagline={tagline} />
      <ol className="mt-16 border-t">
        {roles.map((r, i) => (
          <li key={`${r.company}-${r.period}`} className="border-b">
            <Reveal className="grid items-start gap-x-8 gap-y-3 py-7 md:grid-cols-[200px_minmax(0,1fr)_160px] lg:grid-cols-[240px_minmax(0,1fr)_160px]">
              <p className="flex items-center gap-2.5 font-geist-mono text-sm md:pt-1.5">
                {i === 0 && <span aria-hidden className="size-2 shrink-0 rounded-full bg-chart-1" />}
                <span className={i === 0 ? "text-foreground" : "text-[var(--hero-3)]"}>{r.period}</span>
              </p>
              <div className="min-w-0">
                <h3 className="text-xl font-medium text-foreground md:text-[22px]">{r.title}</h3>
                <p className="mt-1.5 text-base text-muted-foreground">{r.company}</p>
                {r.points.length > 0 && (
                  <ul className="mt-1.5 max-w-[560px] space-y-1 text-[15px] leading-[1.5] text-muted-foreground">
                    {r.points.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                )}
                <Details fields={r.details} className="mt-4" />
              </div>
              {r.place && <p className="text-sm text-[var(--hero-3)] md:pt-1.5">{r.place}</p>}
            </Reveal>
          </li>
        ))}
      </ol>
      <Details fields={details} className="mt-14" />
    </div>
  );
}
