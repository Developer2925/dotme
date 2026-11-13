"use client";

import { useRef, useState } from "react";

type Img = { src: string; thumb: string; alt: string; w: number; h: number };

/** Grid of screenshots; each opens full size in a native <dialog> (Escape closes, focus returns to the thumbnail). */
export function Gallery({ images, closeLabel }: { images: Img[]; closeLabel: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Img | null>(null);
  if (!images.length) return null;
  return (
    <>
      <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
        {images.map((img) => (
          <li key={img.src}>
            <button
              type="button"
              onClick={() => {
                setOpen(img);
                dialog.current?.showModal();
              }}
              className="block w-full overflow-hidden rounded-xl border transition-transform duration-150 ease-out active:scale-[0.98]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- already resized WebP from /media */}
              <img src={img.thumb} alt={img.alt} width={img.w} height={img.h} loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover object-top" />
            </button>
          </li>
        ))}
      </ul>
      <dialog
        ref={dialog}
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="m-auto max-h-[90svh] max-w-[min(92vw,1600px)] rounded-2xl bg-transparent p-0 outline-none backdrop:bg-black/70"
      >
        {open && (
          <figure className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- already resized WebP from /media */}
            <img src={open.src} alt={open.alt} width={open.w} height={open.h} className="max-h-[90svh] w-auto rounded-2xl" />
            <form method="dialog" className="absolute right-3 top-3">
              <button className="rounded-full bg-background/90 px-3 py-1.5 text-sm">{closeLabel}</button>
            </form>
          </figure>
        )}
      </dialog>
    </>
  );
}
