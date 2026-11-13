"use client";

import { motion } from "motion/react";
import { useMemo, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { ProjectOrbitCarousel, type OrbitItem } from "../ui/project-orbit-carousel";
import { SectionHeading } from "../section-heading";

export type ProjectItem = OrbitItem & { kind: "professional" | "personal" };

type Props = { items: ProjectItem[]; t: Dictionary["projects"]; title: string };

export function Projects({ items, t, title }: Props) {
  const [kind, setKind] = useState<ProjectItem["kind"]>("professional");
  const list = useMemo(() => items.filter((p) => p.kind === kind), [items, kind]);
  const labels = useMemo(
    () => ({
      region: t.region,
      choose: t.choose,
      details: t.details,
      overview: t.overview,
      tags: t.stack,
      prev: t.prev,
      next: t.next,
      open: t.open,
      status: (n: number, total: number, name: string) =>
        t.status.replace("{n}", String(n)).replace("{total}", String(total)).replace("{name}", name),
    }),
    [t],
  );

  const header = (
    <div className="mx-auto flex w-full max-w-7xl flex-wrap items-end justify-between gap-6 px-6 pt-24 md:px-12">
      <SectionHeading index="02" title={title} kicker={`${list.length}`} />
      <div role="group" aria-label={t.tabsLabel} className="flex rounded-full border bg-card/60 p-1">
        {(["professional", "personal"] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
            className={`relative rounded-full px-4 py-2 text-sm transition-colors duration-200 active:scale-[0.97] ${
              kind === k ? "text-background" : "text-muted-foreground hover-fine:text-foreground"
            }`}
          >
            {kind === k && (
              <motion.span
                layoutId="project-tab"
                transition={{ type: "spring", duration: 0.4, bounce: 0.15 }}
                className="absolute inset-0 rounded-full bg-foreground"
              />
            )}
            <span className="relative">{t[k]}</span>
          </button>
        ))}
      </div>
    </div>
  );

  // key: a new list rebuilds the carousel and its ScrollTrigger
  return <ProjectOrbitCarousel key={kind} items={list} labels={labels} header={header} />;
}
