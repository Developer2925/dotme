import { Details } from "@/components/details";
import type { ResolvedField } from "@/lib/content/resolve";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { SectionHeading } from "../section-heading";
import { TransitionLink } from "../transition/transition-provider";
import { ProjectIndex } from "./project-index";

export type ProjectItem = {
  slug: string;
  title: string;
  summary: string;
  description: string;
  year: string;
  kind: string;
  personal: boolean;
  stack: string[];
  href: string;
  cover: { src: string; alt: string } | null;
};

type Props = { items: ProjectItem[]; t: Dictionary["projects"]; title: string; alt: string; details?: ResolvedField[] };

/** Figma B (目次): professional work as a numbered index with a live preview; personal work folds into one line. */
export function Projects({ items, t, title, alt, details }: Props) {
  const work = items.filter((p) => !p.personal);
  const index = work.length ? work : items;
  const earlier = work.length ? items.filter((p) => p.personal) : [];
  const years = earlier.map((p) => p.year).sort();
  const span = years.length ? (years[0] === years.at(-1) ? years[0] : `${years[0]}–${years.at(-1)}`) : "";

  return (
    <div className="px-5 py-24 md:px-10 lg:px-[5.5%] lg:py-32">
      <SectionHeading title={title} alt={alt} tagline={t.tagline} />
      <ProjectIndex items={index} open={t.open} />

      {earlier.length > 0 && (
        <div className="mt-14 flex flex-col gap-3 border-t pt-6 font-geist md:flex-row md:items-baseline md:gap-8">
          <h3 className="shrink-0 font-geist-mono text-[13px] font-normal text-[var(--hero-3)]">
            {t.personal} · {span}
          </h3>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[15px]">
            {earlier.map((p) => (
              <li key={p.slug}>
                <TransitionLink href={p.href} className="text-muted-foreground transition-colors duration-150 hover-fine:text-foreground focus-visible:text-foreground">
                  {p.title}
                </TransitionLink>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Details fields={details} className="mt-12" />
    </div>
  );
}
