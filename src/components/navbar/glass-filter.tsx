"use client";

import { useEffect, useState, type RefObject } from "react";
import { displacementMap } from "./glass-math";

type Map = { url: string; w: number; h: number; scale: number };

/** Only Chromium renders an SVG filter inside `backdrop-filter`; elsewhere it would drop the blur too, so the plain blur stays. */
const refractsBackdrop = () =>
  typeof navigator !== "undefined" && !!(navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands.some((b) => b.brand === "Chromium");

/**
 * Turns the glass on `target` into a lens: content behind it is bent at the rim and magnified.
 * Builds a displacement map for the element's size, exposes it as the SVG filter `#id`, and flags the element with
 * `data-refract` so the CSS switches its backdrop-filter to that filter. Without support nothing changes.
 */
export function GlassFilter({ target, id, bezel = 14, zoom = 1.12 }: { target: RefObject<HTMLElement | null>; id: string; bezel?: number; zoom?: number }) {
  const [map, setMap] = useState<Map | null>(null);

  useEffect(() => {
    const el = target.current;
    if (!el || !refractsBackdrop()) return;
    const build = () => {
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      if (!w || !h) return;
      const { data, scale } = displacementMap(w, h, { radius: Math.min(h / 2, 24), bezel: Math.min(bezel, h / 2), zoom });
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d")?.putImageData(new ImageData(data, w, h), 0, 0);
      setMap({ url: canvas.toDataURL(), w, h, scale });
    };
    build();
    const ro = new ResizeObserver(build);
    ro.observe(el);
    return () => ro.disconnect();
  }, [target, bezel, zoom]);

  useEffect(() => {
    const el = target.current;
    if (!el || !map) return;
    el.dataset.refract = "";
    return () => {
      delete el.dataset.refract;
    };
  }, [target, map]);

  if (!map) return null;
  return (
    <svg aria-hidden="true" width="0" height="0" className="pointer-events-none absolute">
      <filter id={id} x="0" y="0" width={map.w} height={map.h} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feImage href={map.url} x="0" y="0" width={map.w} height={map.h} preserveAspectRatio="none" result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale={map.scale} xChannelSelector="R" yChannelSelector="G" result="bent" />
        <feGaussianBlur in="bent" stdDeviation="1.2" />
      </filter>
    </svg>
  );
}
