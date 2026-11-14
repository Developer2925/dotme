"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { TransitionLink } from "../transition/transition-provider";
import { fitSize, scrollSteps, segmentFor, stepDirection, stripStart, trackHeight, wrapIndex } from "./orbit-math";

gsap.registerPlugin(ScrollTrigger);

/*
 * Adapted from 21st.dev "Dish Orbit Carousel": the item disc swings out on a wide orbit while the next swings in,
 * the two-weight title wipes and the detail card cross-fades. Page scroll drives it (pinned).
 * Changes for this site: project fields instead of dishes, no embedded font (CSP blocks data: fonts), site colour
 * tokens instead of --color-* (not emitted by Tailwind v4 @theme inline), no loop (it would trap the page scroll),
 * no likes / play / order / search / menu, an optional header slot, translated labels.
 */

export type OrbitItem = {
  /** Thin first title line. */
  title: string;
  /** Heavy second title line. */
  subtitle: string;
  /** Square, ideally round cut-out with transparent background. */
  image: string;
  alt: string;
  eyebrow: string;
  /** Two-line label under the thumbnail. */
  label: string;
  /** Big number on the badge. */
  badge: string;
  heading: string;
  meta: string;
  description: string;
  tags: string[];
  /** Small image for the strip; falls back to `image`. */
  thumb?: string;
  /** A real screenshot instead of the transparent preview card: "wide" crops to a landscape card, "tall" shows a phone screen whole. */
  photo?: "wide" | "tall";
  /** Arc + badge colour (hex or rgb()). */
  accent: string;
  /** Case-study page for this item. */
  href: string;
};

export type OrbitLabels = {
  region: string;
  choose: string;
  details: string;
  overview: string;
  tags: string;
  prev: string;
  next: string;
  open: string;
  /** e.g. "Project {n} of {total}: {name}" */
  status: (n: number, total: number, name: string) => string;
};

type Props = {
  items: OrbitItem[];
  labels: OrbitLabels;
  height?: string;
  header?: React.ReactNode;
  className?: string;
};

const SWING = 50;
const ITEM = 118;
const VISIBLE = 4;

const CSS =
  ".dsh-trk{position:relative;width:100%}" +
  ".dsh-root{position:sticky;top:0;overflow:hidden;width:100%;background:var(--background);color:var(--foreground);" +
  "font-family:var(--font-sans);container-type:inline-size;display:flex;flex-direction:column;-webkit-tap-highlight-color:transparent}" +
  ".dsh-root *{box-sizing:border-box}" +
  ".dsh-root:focus-visible{outline:2px solid var(--chart-1);outline-offset:-4px}" +
  ".dsh-header{position:absolute;left:0;right:0;top:0;z-index:2}" +
  ".dsh-canvas{position:absolute;left:50%;top:54%;width:960px;height:520px;transform:translate(-50%,-50%) scale(var(--dsh-s,1));transform-origin:50% 50%}" +
  ".dsh-btn{appearance:none;border:0;background:none;color:inherit;font:inherit;padding:0;margin:0;cursor:pointer}" +
  ".dsh-btn:focus-visible{outline:2px solid var(--chart-1);outline-offset:3px;border-radius:10px}" +
  ".dsh-pager{position:absolute;left:70px;top:158px;display:flex;flex-direction:column;align-items:center}" +
  // 24x24 hit area (WCAG target size); only the thin bar inside is drawn
  ".dsh-dot{width:24px;height:24px;display:grid;place-items:center}" +
  ".dsh-dot i{display:block;width:3px;height:3px;border-radius:3px;background:var(--foreground);opacity:.45;transition:height .45s cubic-bezier(.3,.7,.2,1),opacity .3s}" +
  ".dsh-dot[aria-current] i{height:22px;opacity:.9;background:var(--chart-1)}" +
  ".dsh-plates{position:absolute;left:130px;top:82px;width:245px;height:245px;touch-action:pan-y}" +
  ".dsh-orbit{position:absolute;inset:0;transform-origin:69% -217%;visibility:hidden;will-change:transform}" +
  ".dsh-orbit>img{display:block;width:245px;height:245px;max-width:none;object-fit:contain;user-select:none;-webkit-user-drag:none;" +
  "filter:drop-shadow(0 16px 22px rgba(0,0,0,.25)) drop-shadow(0 3px 5px rgba(0,0,0,.12))}" +
  ".dsh-orbit>img.dsh-photo{height:170px;margin-top:38px;object-fit:cover;object-position:top;border-radius:18px;filter:none;box-shadow:0 18px 40px -18px rgba(0,0,0,.45)}" +
  ".dsh-orbit>img.dsh-tall{width:auto;height:245px;margin:0 auto;object-fit:contain;border-radius:22px}" +
  ".dsh-head{position:absolute;left:388px;top:96px;width:330px;height:150px}" +
  ".dsh-hd{position:absolute;inset:0;visibility:hidden}" +
  ".dsh-eye{font-family:var(--font-mono);font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--chart-1);margin:0 0 4px 2px}" +
  // The wipe animation clips to the title's box. line-height:1 leaves no room for descenders (p, g, y, J), so the box
  // gets .25em of padding below the baseline and the same negative margin: glyphs stay inside the clip, layout is unchanged.
  ".dsh-t1,.dsh-t2{display:block;white-space:nowrap;line-height:1;margin:0;padding-bottom:.25em;margin-bottom:-.25em}" +
  ".dsh-t1{font-weight:200;letter-spacing:-.015em;margin-top:6px}" +
  ".dsh-t2{font-family:var(--font-serif);font-weight:600;letter-spacing:-.02em;margin-top:6px;color:color-mix(in oklab,var(--foreground) 92%,transparent)}" +
  ".dsh-card{position:absolute;left:722px;top:112px;width:223px;padding:18px 20px 20px;border-radius:20px;" +
  "background:color-mix(in oklab,var(--card) 80%,transparent);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid var(--border);" +
  "box-shadow:0 18px 40px -24px rgba(0,0,0,.35)}" +
  ".dsh-tabs{display:flex;justify-content:space-between;padding:0 6px 0 6px;font-size:12px;margin-bottom:16px}" +
  ".dsh-tab{color:var(--muted-foreground);font-weight:500;padding:3px 0}" +
  ".dsh-tab[aria-selected=true]{color:var(--foreground);font-weight:600;box-shadow:inset 0 -1px 0 var(--chart-1)}" +
  ".dsh-bodies{display:grid}" +
  ".dsh-body{grid-area:1/1;visibility:hidden}" +
  ".dsh-rate{position:relative;height:56px;margin:0 0 12px 0}" +
  ".dsh-badge{position:absolute;left:0;top:0;width:46px;height:56px;border-radius:10px}" +
  ".dsh-num{position:absolute;left:8px;top:6px;font-family:var(--font-serif);font-size:32px;font-weight:600;letter-spacing:-.04em;line-height:1;color:#1E1E1E}" +
  ".dsh-chef{font-size:14px;font-weight:600;line-height:1.3;margin:0}" +
  ".dsh-kit{font-family:var(--font-mono);font-size:10px;color:var(--muted-foreground);margin:6px 0 10px}" +
  ".dsh-desc{font-size:12px;line-height:1.45;margin:0;color:var(--muted-foreground);display:-webkit-box;-webkit-line-clamp:7;-webkit-box-orient:vertical;overflow:hidden}" +
  ".dsh-ing{display:flex;flex-wrap:wrap;gap:5px;margin:0;padding:0;list-style:none}" +
  ".dsh-ing li{font-family:var(--font-mono);font-size:10.5px;padding:4px 9px;border-radius:99px;background:color-mix(in oklab,var(--foreground) 7%,transparent)}" +
  ".dsh-open{display:inline-block;margin-top:14px;font-family:var(--font-mono);font-size:11px;letter-spacing:.06em;color:var(--chart-1);text-decoration:none;border-bottom:1px solid currentColor;padding-bottom:1px}" +
  ".dsh-strip{position:absolute;left:130px;top:362px;width:550px;height:122px;display:flex;align-items:center}" +
  ".dsh-arrow{width:36px;height:36px;display:grid;place-items:center;flex:none}" +
  ".dsh-arrow svg{width:12px;height:16px;fill:currentColor}" +
  ".dsh-win{position:relative;width:" + ITEM * VISIBLE + "px;height:122px;overflow:hidden;flex:none;margin:0 2px;" +
  "-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent);mask-image:linear-gradient(90deg,#000 88%,transparent)}" +
  ".dsh-track{position:absolute;left:0;top:0;display:flex;transition:transform .6s cubic-bezier(.65,0,.35,1)}" +
  ".dsh-th{width:" + ITEM + "px;height:122px;display:flex;justify-content:center;padding-top:3px}" +
  ".dsh-th .dsh-btn{width:80px;height:116px;border-radius:14px;display:flex;flex-direction:column;align-items:center;gap:7px;padding-top:9px;transition:background .45s}" +
  ".dsh-th .dsh-btn[aria-current]{background:color-mix(in oklab,var(--card) 80%,transparent);box-shadow:0 10px 24px -16px rgba(0,0,0,.35)}" +
  ".dsh-th img{width:56px;height:56px;max-width:none;object-fit:contain;filter:drop-shadow(0 4px 6px rgba(0,0,0,.18));transition:transform .45s}" +
  ".dsh-th .dsh-btn[aria-current] img{transform:scale(1.06)}" +
  ".dsh-th img.dsh-photo{width:64px;height:42px;margin-top:7px;object-fit:cover;object-position:top;border-radius:8px;filter:none}" +
  ".dsh-th img.dsh-tall{width:26px;height:56px;margin-top:0;object-fit:contain;border-radius:5px}" +
  ".dsh-th span{font-size:10px;line-height:1.25;text-align:center;font-weight:500;color:color-mix(in oklab,var(--foreground) 78%,transparent);max-width:78px}" +
  ".dsh-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
  "@container (max-width:639px){" +
  // Phones: one column that always fits the screen. Header, project title and card keep their height; the image takes
  // what is left (flex), so on short screens (Galaxy S24 with the address bar: 360×~690) it shrinks instead of the
  // card being cut off at the bottom. The column itself is set on .dsh-root in the base rule: a container query cannot
  // style its own container. On desktop every child of .dsh-root is absolutely positioned, so the column is inert there.
  ".dsh-header{position:relative;flex:none}" +
  ".dsh-canvas{position:relative;left:auto;top:auto;width:100%;height:auto;flex:1 1 auto;min-height:0;transform:none;display:flex;flex-direction:column;align-items:center;padding:12px 16px 14px}" +
  ".dsh-pager{left:14px;top:24px}" +
  ".dsh-plates{position:relative;left:auto;top:auto;flex:1 1 auto;min-height:0;height:auto;width:auto;aspect-ratio:1;max-width:min(46vw,26svh);max-height:min(46vw,26svh)}" +
  ".dsh-orbit>img{width:100%;height:100%}" +
  ".dsh-orbit>img.dsh-photo{height:72%;margin-top:14%}" +
  ".dsh-orbit>img.dsh-tall{height:100%;margin:0 auto}" +
  ".dsh-head{position:relative;left:auto;top:auto;flex:none;width:100%;height:86px;margin-top:6px}" +
  ".dsh-hd{text-align:center;transform:scale(.62);transform-origin:50% 0}" +
  ".dsh-card{position:relative;left:auto;top:auto;flex:none;width:100%;max-width:420px;margin-top:4px;padding:14px 16px 16px}" +
  ".dsh-tabs{margin-bottom:10px}" +
  ".dsh-rate{display:none}" +
  ".dsh-desc{-webkit-line-clamp:3}" +
  ".dsh-open{margin-top:10px}" +
  ".dsh-strip{display:none}" +
  "}" +
  "@media (prefers-reduced-motion:reduce){.dsh-track,.dsh-dot,.dsh-dot i,.dsh-th .dsh-btn,.dsh-th img{transition:none}}";

const HIDE_1 = "inset(0% 0% 0% 100%)";
const HIDE_2 = "inset(0% 100% 0% 0%)";
const SHOW = "inset(0% 0% 0% 0%)";

const photoClass = (photo: OrbitItem["photo"]) => (photo === "tall" ? "dsh-photo dsh-tall" : photo ? "dsh-photo" : undefined);

export function ProjectOrbitCarousel({ items, labels, height = "100svh", header, className }: Props) {
  const n = items.length;
  const [index, setIndex] = useState(0);
  const [tab, setTab] = useState<"overview" | "tags">("overview");

  const trackRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const segRef = useRef(0);
  const indexRef = useRef(0);
  const orbits = useRef<(HTMLDivElement | null)[]>([]);
  const heads = useRef<(HTMLDivElement | null)[]>([]);
  const bodies = useRef<(HTMLDivElement | null)[]>([]);
  const shown = useRef(-1);
  const dirRef = useRef<1 | -1>(1);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const reducedRef = useRef(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  // Fit the 960 x 520 design canvas to the root.
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const fit = () => el.style.setProperty("--dsh-s", String(Math.min(el.clientWidth / 960, (el.clientHeight * 0.86) / 520, 1.5)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => (reducedRef.current = mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // The swap. Every item is in the DOM; GSAP only moves the outgoing and incoming ones.
  useLayoutEffect(() => {
    const from = shown.current;
    const to = index;
    const parts = (i: number) => {
      const head = heads.current[i];
      return {
        orbit: orbits.current[i],
        head,
        eye: head?.querySelector(".dsh-eye") ?? null,
        t1: head?.querySelector(".dsh-t1") ?? null,
        t2: head?.querySelector(".dsh-t2") ?? null,
        body: bodies.current[i],
      };
    };
    if (tlRef.current) tlRef.current.progress(1).kill();
    const b = parts(to);
    if (from === -1 || from === to || from >= n || reducedRef.current) {
      for (let i = 0; i < n; i++)
        if (i !== to) {
          const p = parts(i);
          gsap.set([p.orbit, p.head, p.body], { autoAlpha: 0 });
        }
      gsap.set([b.orbit, b.head, b.body, b.eye], { autoAlpha: 1, rotation: 0, y: 0 });
      gsap.set([b.t1, b.t2], { clipPath: SHOW });
      shown.current = to;
      return;
    }
    const a = parts(from);
    const d = dirRef.current;
    const tl = gsap.timeline({ onComplete: () => void (tlRef.current = null) });
    tlRef.current = tl;
    tl.to(a.orbit, { rotation: SWING * d, duration: 0.62, ease: "power2.in" }, 0)
      .set(a.orbit, { autoAlpha: 0, rotation: 0 }, 0.62)
      .fromTo(b.orbit, { autoAlpha: 1, rotation: -SWING * d }, { rotation: 0, duration: 0.95, ease: "power3.out" }, 0.3);
    tl.to(a.t1, { clipPath: HIDE_1, duration: 0.42, ease: "power2.in" }, 0)
      .to(a.t2, { clipPath: HIDE_2, duration: 0.42, ease: "power2.in" }, 0.06)
      .to(a.eye, { autoAlpha: 0, duration: 0.25 }, 0)
      .set(a.head, { autoAlpha: 0 }, 0.5)
      .set(b.head, { autoAlpha: 1 }, 0.5)
      .fromTo(b.eye, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" }, 0.55)
      .fromTo(b.t1, { clipPath: HIDE_1 }, { clipPath: SHOW, duration: 0.7, ease: "power3.out" }, 0.55)
      .fromTo(b.t2, { clipPath: HIDE_2 }, { clipPath: SHOW, duration: 0.7, ease: "power3.out" }, 0.62);
    tl.to(a.body, { autoAlpha: 0, y: -6, duration: 0.3, ease: "power1.in" }, 0.05).set(b.body, { autoAlpha: 1, y: 0 }, 0.4);
    if (b.body) tl.fromTo(b.body.children, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.06, ease: "power2.out" }, 0.4);
    shown.current = to;
  }, [index, n, items]);

  useEffect(() => () => void tlRef.current?.kill(), []);

  const select = (next: number, dir: 1 | -1) => {
    if (next === indexRef.current) return;
    dirRef.current = dir;
    indexRef.current = next;
    setIndex(next);
  };

  // Page scroll drives the item: the stage pins, one stretch of scroll per item. No loop: the page must scroll on.
  const steps = scrollSteps(n, false);
  useEffect(() => {
    const track = trackRef.current;
    if (!track || steps < 1) return;
    const trigger = ScrollTrigger.create({
      trigger: track,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        const seg = Math.round(self.progress * steps);
        if (seg === segRef.current) return;
        const dir = seg > segRef.current ? 1 : -1;
        segRef.current = seg;
        select(wrapIndex(seg, n), dir);
      },
    });
    stRef.current = trigger;
    // stacked sections above change height after fonts/images load
    const refresh = () => ScrollTrigger.refresh();
    const ro = new ResizeObserver(refresh);
    ro.observe(document.body);
    return () => {
      ro.disconnect();
      trigger.kill();
      stRef.current = null;
    };
  }, [steps, n]);

  // Buttons, keys and swipes jump to an item and move the scroll to its stretch, so the two stay in step.
  const go = (to: number, dir?: 1 | -1) => {
    if (n < 2) return;
    const next = wrapIndex(to, n);
    if (next === index) return;
    const st = stRef.current;
    const y = st ? st.scroll() : 0;
    if (st && y >= st.start - 1 && y <= st.end + 1) {
      const seg = segmentFor(next, segRef.current, n, false);
      segRef.current = seg;
      st.scroll(st.start + ((st.end - st.start) * seg) / steps);
    }
    select(next, dir ?? stepDirection(index, next, n));
  };
  const step = (d: 1 | -1) => go(index + d, d);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    }
  };
  const onPointerDown = (e: React.PointerEvent) => void (swipe.current = { x: e.clientX, y: e.clientY });
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y) * 1.4) step(dx < 0 ? 1 : -1);
  };

  const start = stripStart(index, n, VISIBLE);
  const item = items[index];

  return (
    <div
      ref={trackRef}
      className={"dsh-trk" + (className ? " " + className : "")}
      style={{ height: trackHeight(n, height) }}
    >
      <div
        ref={rootRef}
        className="dsh-root"
        style={{ height }}
        role="region"
        aria-roledescription="carousel"
        aria-label={labels.region}
        tabIndex={0}
        onKeyDown={onKeyDown}
      >
        <style>{CSS}</style>
        {header && <div className="dsh-header">{header}</div>}

        <div className="dsh-canvas">
          <div className="dsh-pager" role="tablist" aria-label={labels.choose}>
            {items.map((d, i) => (
              <button
                key={d.label}
                type="button"
                role="tab"
                className="dsh-btn dsh-dot"
                aria-selected={i === index}
                aria-current={i === index ? "true" : undefined}
                aria-label={d.label}
                onClick={() => go(i)}
              >
                <i />
              </button>
            ))}
          </div>

          <div className="dsh-plates" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (swipe.current = null)}>
            {items.map((d, i) => (
              <div key={d.label} ref={(el) => void (orbits.current[i] = el)} className="dsh-orbit" aria-hidden={i !== index}>
                {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URIs, nothing for next/image to optimise */}
                <img src={d.image} alt={d.alt} width={245} height={245} draggable={false} className={photoClass(d.photo)} />
              </div>
            ))}
          </div>

          <div className="dsh-head" aria-live="polite">
            {items.map((d, i) => (
              <div key={d.label} ref={(el) => void (heads.current[i] = el)} className="dsh-hd" aria-hidden={i !== index}>
                <p className="dsh-eye">{d.eyebrow}</p>
                <h3 style={{ margin: 0, font: "inherit" }}>
                  <span className="dsh-t1" style={{ fontSize: fitSize(d.title.length, 52, 330, 0.56) + "px" }}>
                    {d.title}
                  </span>
                  <span className="dsh-t2" style={{ fontSize: fitSize(d.subtitle.length, 60, 320, 0.6) + "px" }}>
                    {d.subtitle}
                  </span>
                </h3>
              </div>
            ))}
          </div>

          <div className="dsh-card">
            <div className="dsh-tabs" role="tablist" aria-label={labels.details}>
              {(["overview", "tags"] as const).map((t) => (
                <button key={t} type="button" role="tab" className="dsh-btn dsh-tab" aria-selected={tab === t} onClick={() => setTab(t)}>
                  {t === "overview" ? labels.overview : labels.tags}
                </button>
              ))}
            </div>
            <div className="dsh-bodies">
              {items.map((d, i) => (
                <div key={d.label} ref={(el) => void (bodies.current[i] = el)} className="dsh-body" aria-hidden={i !== index}>
                  <div className="dsh-rate">
                    <div className="dsh-badge" style={{ background: d.accent }} />
                    <span className="dsh-num">{d.badge}</span>
                  </div>
                  <p className="dsh-chef">{d.heading}</p>
                  <p className="dsh-kit">{d.meta}</p>
                  {tab === "overview" ? (
                    <p className="dsh-desc">{d.description}</p>
                  ) : (
                    <ul className="dsh-ing">
                      {d.tags.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  )}
                  <TransitionLink
                    href={d.href}
                    tabIndex={i === index ? 0 : -1}
                    data-cursor="Open"
                    className="dsh-open"
                  >
                    {labels.open} →
                  </TransitionLink>
                </div>
              ))}
            </div>
          </div>

          <div className="dsh-strip">
            <button type="button" className="dsh-btn dsh-arrow" aria-label={labels.prev} onClick={() => step(-1)}>
              <svg viewBox="0 0 12 16" aria-hidden="true">
                <path d="M11 0v16L0 8z" />
              </svg>
            </button>
            <div className="dsh-win">
              <div className="dsh-track" style={{ transform: `translateX(${-start * ITEM}px)` }}>
                {items.map((d, i) => (
                  <div key={d.label} className="dsh-th">
                    <button type="button" className="dsh-btn" aria-current={i === index ? "true" : undefined} onClick={() => go(i)}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- same data URI as the plate */}
                      <img src={d.thumb ?? d.image} alt="" width={56} height={56} draggable={false} className={photoClass(d.photo)} />
                      <span>{d.label}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <button type="button" className="dsh-btn dsh-arrow" aria-label={labels.next} onClick={() => step(1)}>
              <svg viewBox="0 0 12 16" aria-hidden="true">
                <path d="M1 0v16l11-8z" />
              </svg>
            </button>
          </div>
        </div>
        <p className="dsh-sr" aria-live="polite">
          {item ? labels.status(index + 1, n, item.label) : ""}
        </p>
      </div>
    </div>
  );
}
