"use client";

import { useState } from "react";
import { TransitionLink } from "../transition/transition-provider";
import { ProjectCover } from "./project-cover";
import type { ProjectItem } from "./projects";

type Props = { items: ProjectItem[]; open: string };

/**
 * Figma 目次: numbered title index on the left; on lg+ a preview on the right follows hover/focus.
 * Previews are stacked in one grid cell and crossfade (opacity only), so switching never shifts layout.
 * Below lg there is no preview: each row carries its own summary.
 */
export function ProjectIndex({ items, open }: Props) {
  const [active, setActive] = useState(0);
  return (
    <div className="mt-12 grid gap-12 lg:mt-16 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)] lg:gap-16">
      <ol className="border-t font-geist">
        {items.map((p, i) => {
          const on = i === active;
          return (
            <li key={p.slug} className="border-b">
              <TransitionLink
                href={p.href}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                data-on={on || undefined}
                className="group relative grid grid-cols-[36px_minmax(0,1fr)_auto] items-baseline gap-x-3 py-4 pl-4 pr-1 md:py-5 lg:items-center"
              >
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 w-[3px] origin-top scale-y-0 bg-chart-1 transition-transform duration-200 ease-out group-data-[on]:scale-y-100 max-lg:hidden"
                />
                <span className="font-geist-mono text-[13px] text-[var(--hero-3)] transition-colors duration-200 lg:group-data-[on]:text-chart-1">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-[22px] leading-tight font-semibold tracking-[-0.015em] text-foreground transition-colors duration-200 [font-variation-settings:'opsz'_14] md:text-[26px] lg:text-[var(--hero-3)] lg:group-data-[on]:text-foreground">
                    {p.title}
                  </span>
                  <span className="mt-1.5 block text-[15px] text-muted-foreground lg:hidden">{p.summary}</span>
                  <span className="mt-1 block font-geist-mono text-xs text-[var(--hero-3)] lg:hidden">
                    {p.kind} · {p.year}
                  </span>
                </span>
                <span
                  aria-hidden
                  className="text-xl text-[var(--hero-3)] transition-[color,transform,opacity] duration-200 ease-out group-hover:translate-x-1 lg:text-chart-1 lg:opacity-0 lg:group-data-[on]:opacity-100"
                >
                  →
                </span>
              </TransitionLink>
            </li>
          );
        })}
      </ol>

      {/* preview: decorative mirror of the active row (the row itself is the link a screen reader uses) */}
      <div className="hidden lg:grid">
        {items.map((p, i) => {
          const on = i === active;
          return (
            <article
              key={p.slug}
              aria-hidden={!on}
              inert={!on}
              className={`col-start-1 row-start-1 self-start overflow-hidden rounded-[20px] border bg-card transition-opacity duration-200 ease-out ${on ? "opacity-100" : "pointer-events-none opacity-0"}`}
            >
              <ProjectCover src={p.cover?.src ?? ""} alt="" fallback={p.title} flat />
              <div className="flex flex-col gap-4 p-7 font-geist">
                <p className="font-geist-mono text-xs text-[var(--hero-3)]">
                  {p.kind} · {p.year}
                </p>
                <p className="max-w-[560px] text-xl leading-[1.35] text-foreground">{p.summary}</p>
                {p.stack.length > 0 && (
                  <p className="font-geist-mono text-xs leading-relaxed text-muted-foreground">{p.stack.join("   ")}</p>
                )}
                <TransitionLink href={p.href} tabIndex={-1} className="group inline-flex w-fit items-center gap-2 text-[15px] font-medium text-foreground">
                  {open}
                  <span aria-hidden className="text-chart-1 transition-transform duration-200 ease-out group-hover:translate-x-1">
                    →
                  </span>
                </TransitionLink>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
