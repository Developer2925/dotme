"use client";

import { useInView } from "motion/react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { Contributions } from "@/lib/contributions";
import { summarize } from "@/lib/contributions";

type Props = { data: Contributions; locale: string; t: Dictionary["activity"] };

const LEVEL_BG = [
  "bg-muted",
  "bg-[color-mix(in_srgb,var(--chart-1)_30%,var(--muted))]",
  "bg-[color-mix(in_srgb,var(--chart-1)_55%,var(--muted))]",
  "bg-[color-mix(in_srgb,var(--chart-1)_80%,var(--muted))]",
  "bg-coral",
];

export function Activity({ data, locale, t }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = useInView(ref, { once: true, margin: "-60px" });
  const wrapRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  // cx/top: the hovered cell's centre-x and top, relative to the (non-scrolling) wrapper
  const [hover, setHover] = useState<{ i: number; cx: number; top: number } | null>(null);
  const [shift, setShift] = useState(0);
  const stats = useMemo(() => summarize(data.days), [data.days]);

  // columns = weeks starting Sunday; pad the first week so weekdays line up
  const pad = new Date(`${data.days[0].date}T00:00:00Z`).getUTCDay();
  const cells = [...Array(pad).fill(null), ...data.days] as (Contributions["days"][number] | null)[];
  const weeks = Math.ceil(cells.length / 7);
  const fmt = new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
  const month = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const months = Array.from({ length: weeks }, (_, w) => {
    const d = cells[w * 7] ?? cells[w * 7 + pad];
    return d && Number(d.date.slice(8)) <= 7 ? month.format(new Date(`${d.date}T00:00:00Z`)) : "";
  });
  const label = (n: number) => (n === 0 ? t.none : `${n} ${n === 1 ? t.one : t.many}`);
  const hovered = hover ? cells[hover.i] : null;

  // keep the tooltip inside the card: nudge it sideways when its centred position would cross either edge
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const tip = tipRef.current;
    if (!hover || !wrap || !tip) return;
    const w = tip.offsetWidth;
    const max = wrap.clientWidth;
    const left = hover.cx - w / 2;
    setShift(Math.max(0, -left) - Math.max(0, left + w - max));
  }, [hover]);

  const tiles = [
    [t.activeDays, `${stats.activeDays}`],
    [t.longest, `${stats.longestStreak} ${t.days}`],
    [t.current, `${stats.currentStreak} ${t.days}`],
    [t.best, stats.best ? `${stats.best.count} · ${fmt.format(new Date(`${stats.best.date}T00:00:00Z`))}` : "—"],
  ];

  return (
    <div ref={ref} className="mt-20 rounded-3xl border bg-card p-6 md:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h3 className="font-serif text-3xl tracking-tight">{t.title}</h3>
        <p className="text-sm text-muted-foreground">
          <span className="font-serif text-3xl text-foreground">{data.total.toLocaleString(locale)}</span> {t.total}
        </p>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border md:grid-cols-4">
        {tiles.map(([k, v]) => (
          <div key={k} className="bg-card p-4">
            <dt className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{k}</dt>
            <dd className="mt-1 text-lg">{v}</dd>
          </div>
        ))}
      </dl>

      {/* the tooltip lives outside the scroller: an overflow container would crop it at the first row and the first/last columns */}
      <div ref={wrapRef} className="relative mt-8">
        <div className="overflow-x-auto pb-2" data-lenis-prevent-wheel>
          <div className="w-max">
            <div aria-hidden className="mb-1 grid gap-[3px] font-mono text-[10px] text-muted-foreground" style={{ gridTemplateColumns: `repeat(${weeks}, 11px)` }}>
              {months.map((m, w) => (
                <span key={w} className="whitespace-nowrap">{m}</span>
              ))}
            </div>
            <div
              role="img"
              aria-label={`${data.total} ${t.total}`}
              className="grid grid-flow-col grid-rows-7 gap-[3px]"
              onPointerLeave={() => setHover(null)}
            >
              {cells.map((d, i) =>
                d ? (
                  <span
                    key={d.date}
                    onPointerEnter={(e) => {
                      const c = e.currentTarget.getBoundingClientRect();
                      const w = wrapRef.current!.getBoundingClientRect();
                      setHover({ i, cx: c.left - w.left + c.width / 2, top: c.top - w.top });
                    }}
                    style={{ transitionDelay: shown ? `${Math.floor(i / 7) * 12}ms` : "0ms" }}
                    className={`size-[11px] rounded-[3px] transition-[opacity,transform] duration-500 ease-out hover-fine:ring-1 hover-fine:ring-foreground ${LEVEL_BG[d.level]} ${
                      shown ? "scale-100 opacity-100" : "scale-50 opacity-0"
                    }`}
                  />
                ) : (
                  <span key={`pad-${i}`} className="size-[11px]" />
                ),
              )}
            </div>
          </div>
        </div>
        {hovered && hover && (
          <div
            ref={tipRef}
            role="status"
            data-activity-tip
            className="pointer-events-none absolute z-10 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs text-background"
            style={{ left: hover.cx, top: hover.top - 6, transform: `translate(calc(-50% + ${shift}px), -100%)` }}
          >
            {label(hovered.count)} {t.on} {fmt.format(new Date(`${hovered.date}T00:00:00Z`))}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-muted-foreground">
        <span>{t.source}</span>
        <span className="flex items-center gap-1">
          {t.less}
          {LEVEL_BG.map((c) => (
            <span key={c} className={`size-[11px] rounded-[3px] ${c}`} />
          ))}
          {t.more}
        </span>
      </div>
    </div>
  );
}
