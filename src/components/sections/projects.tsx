"use client";

import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { Details } from "@/components/details";
import type { ResolvedField } from "@/lib/content/resolve";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { useIdleReady } from "@/hooks/use-idle-ready";
import { trackHeight } from "../ui/orbit-math";
import type { OrbitItem } from "../ui/project-orbit-carousel";
import { SectionHeading } from "../section-heading";

type Carousel = typeof import("../ui/project-orbit-carousel").ProjectOrbitCarousel;

export type ProjectItem = OrbitItem & { kind: "professional" | "personal" };

type Props = { items: ProjectItem[]; t: Dictionary["projects"]; title: string; details?: ResolvedField[] };

export function Projects({ items, t, title, details }: Props) {
  const idle = useIdleReady();
  // GSAP + ScrollTrigger (~50 KB gzipped) load after the page is idle, not on the critical path.
  // Loaded by hand rather than next/dynamic: that renders nothing while the chunk loads, which collapsed this
  // section to 0 height for a moment and dragged every section below it (and the scroll position) up and back.
  const [Carousel, setCarousel] = useState<Carousel | null>(null);
  useEffect(() => {
    if (!idle) return;
    let live = true;
    import("../ui/project-orbit-carousel").then((m) => live && setCarousel(() => m.ProjectOrbitCarousel));
    return () => {
      live = false;
    };
  }, [idle]);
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
    <div className="mx-auto flex w-full max-w-7xl flex-wrap items-end justify-between gap-4 px-6 pt-20 sm:gap-6 md:px-12 md:pt-24 [@media(max-height:620px)]:pt-14">
      <SectionHeading index="02" title={title} kicker={`${list.length}`} />
      <div role="group" aria-label={t.tabsLabel} className="flex rounded-full border bg-card/60 p-1">
        {(["professional", "personal"] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
            className={`relative rounded-full px-3 py-1.5 text-xs transition-colors sm:px-4 sm:py-2 sm:text-sm duration-200 active:scale-[0.97] ${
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

  // Until idle: same-height placeholder (no layout shift) with the header and a text list for crawlers and screen readers
  // section-level custom fields sit under the pinned carousel
  const extra = details?.length ? (
    <div className="mx-auto max-w-7xl px-6 pb-16 md:px-12">
      <Details fields={details} />
    </div>
  ) : null;

  if (!idle || !Carousel) {
    return (
      <>
      <div className="relative w-full" style={{ height: trackHeight(list.length) }}>
        <div className="sticky top-0 h-svh overflow-hidden bg-background">
          <div className="absolute inset-x-0 top-0 z-[2]">{header}</div>
          <ul className="sr-only">
            {list.map((p) => (
              <li key={p.label}>
                <h3>{p.label}</h3>
                <p>{p.heading}</p>
                <p>{p.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {extra}
      </>
    );
  }

  // key: a new list rebuilds the carousel and its ScrollTrigger
  return (
    <>
      <Carousel key={kind} items={list} labels={labels} header={header} />
      {extra}
    </>
  );
}
