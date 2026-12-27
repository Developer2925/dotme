"use client";

import { useInView } from "motion/react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { Contributions } from "@/lib/contributions";
import { summarize } from "@/lib/contributions";

type Props = { data: Contributions; locale: string; t: Dictionary["activity"] };

const LEVEL_BG = [
  "bg-border",
  "bg-[color-mix(in_srgb,var(--chart-1)_30%,var(--border))]",
  "bg-[color-mix(in_srgb,var(--chart-1)_55%,var(--border))]",
  "bg-[color-mix(in_srgb,var(--chart-1)_80%,var(--border))]",
  "bg-chart-1",
];

export function Activity({ data, locale, t }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = useInView(ref, { once: true, margin: "-60px" });
  const wrapRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  // cx/top: the hovered cell's centre-x and top, relative to the (non-scrolling) wrapper
  const [hover, setHover] = useState<{ i: number; cx: number; top: number } | null>(null);
  const [shift, setShift] = useState(0);
  const stats = useMemo(() => summarize(data.days), [data.days]);

  // columns = weeks starting Sunday; pad the first week so weekdays line up
  const pad = new Date(`${data.days[0].date}T00:00:00Z`).getUTCDay();
  const cells = [...Array(pad).fill(null), ...data.days] as (Contributions["days"][number] | null)[];
  const fmt = new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
  const label = (n: number) => (n === 0 ? t.none : `${n} ${n === 1 ? t.one : t.many}`);
  const hovered = hover ? cells[hover.i] : null;

  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const grab = useRef<{ id: number; x: number; left: number } | null>(null);
  const today = data.days[data.days.length - 1]?.date;

  // custom scrollbar: the native one is hidden; the thumb mirrors the scroller and hides when nothing overflows
  const syncThumb = () => {
    const el = scrollRef.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!el || !track || !thumb) return;
    const over = el.scrollWidth > el.clientWidth + 1;
    track.hidden = !over;
    if (!over) return;
    const w = (el.clientWidth / el.scrollWidth) * track.clientWidth;
    const x = (el.scrollLeft / (el.scrollWidth - el.clientWidth)) * (track.clientWidth - w);
    thumb.style.width = `${w}px`;
    thumb.style.transform = `translateX(${x}px)`;
  };

  // on a narrow screen the grid scrolls: open it on today, the newest square, not a year ago
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = el.scrollWidth;
    syncThumb();
    const ro = new ResizeObserver(syncThumb);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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
    [t.best, stats.best ? `${stats.best.count} · ${fmt.format(new Date(`${stats.best.date}T00:00:00Z`))}` : "—"],
  ];

  return (
    <div ref={ref} className="mt-16 rounded-[20px] border bg-background p-6 md:p-8">
      <h3 className="sr-only">{t.title}</h3>
      <div className="flex flex-wrap items-end gap-x-12 gap-y-6">
        <p className="flex flex-col gap-1">
          <span className="font-display text-[44px] font-semibold leading-none tracking-[-0.02em] text-foreground md:text-[56px] [font-variation-settings:'opsz'_14]">
            {data.total.toLocaleString(locale)}
          </span>
          <span className="text-sm text-muted-foreground">{t.total}</span>
        </p>
        <dl className="flex flex-wrap gap-x-12 gap-y-4">
          {tiles.map(([k, v]) => (
            <div key={k} className="flex flex-col-reverse gap-1">
              <dt className="text-[13px] text-[var(--hero-3)]">{k}</dt>
              <dd className="font-geist-mono text-xl font-medium text-foreground">{v}</dd>
            </div>
          ))}
        </dl>
        <a
          href="https://github.com/Developer2925"
          target="_blank"
          rel="noreferrer"
          className="font-geist-mono text-[13px] text-[var(--hero-3)] transition-colors duration-200 hover-fine:text-foreground lg:ml-auto"
        >
          github.com/Developer2925
        </a>
      </div>

      {/* the tooltip lives outside the scroller: an overflow container would crop it at the first row and the first/last columns */}
      <div ref={wrapRef} className="relative mt-6">
        <div ref={scrollRef} onScroll={syncThumb} className="-m-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" data-lenis-prevent-wheel>
          {/* p-1 inside, -m-1 outside: room for the today/hover ring so the scroller does not clip it, cells stay aligned */}
          <div className="w-max p-1">
            <div
              role="img"
              aria-label={`${data.total} ${t.total}`}
              className="grid grid-flow-col grid-rows-7 gap-1"
              onPointerLeave={() => setHover(null)}
            >
              {cells.map((d, i) =>
                d ? (
                  <span
                    key={d.date}
                    data-today={d.date === today || undefined}
                    onPointerEnter={(e) => {
                      const c = e.currentTarget.getBoundingClientRect();
                      const w = wrapRef.current!.getBoundingClientRect();
                      setHover({ i, cx: c.left - w.left + c.width / 2, top: c.top - w.top });
                    }}
                    style={{ transitionDelay: shown ? `${Math.floor(i / 7) * 12}ms` : "0ms" }}
                    className={`size-3 rounded-[3px] transition-[opacity,transform] xl:size-3.5 duration-500 ease-out hover-fine:ring-1 hover-fine:ring-foreground data-[today]:ring-1 data-[today]:ring-foreground data-[today]:ring-offset-1 data-[today]:ring-offset-background ${LEVEL_BG[d.level]} ${
                      shown ? "scale-100 opacity-100" : "scale-50 opacity-0"
                    }`}
                  />
                ) : (
                  <span key={`pad-${i}`} className="size-3 xl:size-3.5" />
                ),
              )}
            </div>
          </div>
        </div>
        <div
          ref={trackRef}
          aria-hidden
          hidden
          className="relative mt-3 h-1.5 touch-none rounded-full bg-border"
          onPointerDown={(e) => {
            const el = scrollRef.current;
            const thumb = thumbRef.current;
            if (!el || !thumb || e.button !== 0) return;
            const r = e.currentTarget.getBoundingClientRect();
            const tw = thumb.getBoundingClientRect();
            // a press on the track (not the thumb) jumps the thumb's centre there first
            if (e.clientX < tw.left || e.clientX > tw.right) {
              const ratio = (e.clientX - r.left - tw.width / 2) / (r.width - tw.width);
              el.scrollLeft = ratio * (el.scrollWidth - el.clientWidth);
            }
            e.currentTarget.setPointerCapture(e.pointerId);
            grab.current = { id: e.pointerId, x: e.clientX, left: el.scrollLeft };
          }}
          onPointerMove={(e) => {
            const g = grab.current;
            const el = scrollRef.current;
            if (!g || g.id !== e.pointerId || !el) return;
            const scale = el.scrollWidth / e.currentTarget.clientWidth;
            el.scrollLeft = g.left + (e.clientX - g.x) * scale;
          }}
          onPointerUp={() => (grab.current = null)}
          onPointerCancel={() => (grab.current = null)}
        >
          <div ref={thumbRef} className="absolute inset-y-0 left-0 cursor-grab rounded-full bg-[var(--hero-3)] transition-colors duration-200 hover-fine:bg-foreground active:cursor-grabbing" />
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

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--hero-3)]">
        <span>{t.source}</span>
        <span className="flex items-center gap-1">
          {t.less}
          {LEVEL_BG.map((c) => (
            <span key={c} className={`size-2.5 rounded-[2px] ${c}`} />
          ))}
          {t.more}
        </span>
      </div>
    </div>
  );
}
