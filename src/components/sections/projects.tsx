import { Details } from "@/components/details";
import type { ResolvedField } from "@/lib/content/resolve";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { SectionHeading } from "../section-heading";
import { ProjectIndex } from "./project-index";

export type ProjectItem = {
  slug: string;
  title: string;
  summary: string;
  description: string;
  year: string;
  kind: string;
  stack: string[];
  href: string;
  cover: { src: string; alt: string } | null;
};

type Props = { items: ProjectItem[]; t: Dictionary["projects"]; title: string; alt: string; details?: ResolvedField[] };

/** Figma B (目次): the first six projects in admin order, as one numbered index with a live preview. */
export function Projects({ items, t, title, alt, details }: Props) {
  return (
    <div className="px-5 py-24 md:px-10 lg:px-[5.5%] lg:py-32">
      <SectionHeading title={title} alt={alt} tagline={t.tagline} />
      <ProjectIndex items={items.slice(0, 6)} open={t.open} />

      <Details fields={details} className="mt-12" />
    </div>
  );
}
