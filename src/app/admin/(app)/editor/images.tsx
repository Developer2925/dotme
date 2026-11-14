"use client";

import { Button, Description, ProgressBar } from "@heroui/react";
import { useRef, useState } from "react";
import type { ImageRef } from "@/lib/content/schema";
import { LText, RemoveButton } from "./fields";

const ACCEPT = ["image/jpeg", "image/png", "image/webp"];
const MAX = 4 * 1024 * 1024; // matches LIMITS.bytes (server); Vercel caps request bodies at 4.5 MB
const MESSAGES: Record<number, string> = {
  403: "Your session expired. Sign in again.",
  413: "That file is larger than 4 MB.",
  415: "Only JPEG, PNG or WebP screenshots can be uploaded.",
  503: "Image storage is unavailable. Try again.",
};

/** XHR rather than fetch: it reports upload progress. */
export function upload(file: File, onProgress: (p: number) => void): Promise<ImageRef> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/admin/upload");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      if (xhr.status !== 201) return reject(new Error(MESSAGES[xhr.status] ?? "Upload failed."));
      const { id, w, h } = JSON.parse(xhr.responseText) as { id: string; w: number; h: number };
      resolve({ id, w, h, alt: { en: "", ja: "" } });
    };
    xhr.onerror = () => reject(new Error("Network error."));
    const body = new FormData();
    body.append("file", file);
    xhr.send(body);
  });
}

function Uploader({ label, onDone, disabled }: { label: string; onDone: (img: ImageRef) => void; disabled?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const busy = progress !== null;

  const take = async (file?: File) => {
    if (!file || disabled || busy) return;
    setError("");
    // quick feedback only; the server decodes and decides
    if (!ACCEPT.includes(file.type)) return setError(MESSAGES[415]);
    if (file.size > MAX) return setError(MESSAGES[413]);
    setProgress(0);
    try {
      onDone(await upload(file, setProgress));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        take(e.dataTransfer.files[0]);
      }}
      className="rounded-2xl border border-dashed border-separator p-4"
    >
      <input ref={input} type="file" accept={ACCEPT.join(",")} hidden onChange={(e) => take(e.target.files?.[0])} />
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="secondary" isDisabled={disabled || busy} onPress={() => input.current?.click()}>
          {busy ? "Uploading…" : label}
        </Button>
        <Description>or drop a JPEG, PNG or WebP here (max 4 MB)</Description>
      </div>
      {busy && (
        <ProgressBar aria-label="Upload progress" value={Math.round(progress * 100)} className="mt-3">
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function Preview({ img, onChange, onRemove }: { img: ImageRef; onChange: (img: ImageRef) => void; onRemove?: () => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
      {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of a /media thumbnail */}
      <img src={`/media/${img.id}?s=thumb`} alt="" width={img.w} height={img.h} className="aspect-[16/10] w-full rounded-xl border border-separator object-cover" />
      <div className="space-y-3">
        <LText label="Alt text: what the screen shows" value={img.alt} onChange={(alt) => onChange({ ...img, alt })} max={140} optionalEn />
        {onRemove && <RemoveButton what="this image" onConfirm={onRemove} />}
      </div>
    </div>
  );
}

export function CoverField({ value, onChange }: { value: ImageRef | null; onChange: (v: ImageRef | null) => void }) {
  return (
    <section className="space-y-3">
      <h4 className="font-medium">Cover (carousel card and case-study header)</h4>
      {value && <Preview img={value} onChange={onChange} onRemove={() => onChange(null)} />}
      <Uploader label={value ? "Replace cover" : "Upload cover"} onDone={onChange} />
    </section>
  );
}

/** Viewer-style gallery: the selected screenshot large with its alt text, thumbnails below to switch. */
export function GalleryField({ value, onChange }: { value: ImageRef[]; onChange: (v: ImageRef[]) => void }) {
  const [selected, setSelected] = useState(0);
  const index = Math.min(selected, Math.max(0, value.length - 1)); // stays valid after a removal
  const current = value[index];

  const update = (img: ImageRef) => onChange(value.map((x, i) => (i === index ? img : x)));
  const move = (d: -1 | 1) => {
    const next = [...value];
    [next[index], next[index + d]] = [next[index + d], next[index]];
    onChange(next);
    setSelected(index + d); // keep the same image selected
  };
  const remove = () => onChange(value.filter((_, i) => i !== index));

  return (
    <section className="space-y-3" aria-label="Gallery (case-study page)">
      <h4 className="font-medium">
        Gallery (case-study page) <span className="text-sm font-normal text-muted">{value.length}/8</span>
      </h4>

      {current && (
        // same layout as a single image (cover): picture left, alt text and actions right
        <div className="grid gap-4 rounded-2xl border border-separator p-4 sm:grid-cols-[12rem_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of a /media thumbnail */}
          <img
            key={current.id}
            src={`/media/${current.id}?s=thumb`}
            alt=""
            width={current.w}
            height={current.h}
            className="aspect-[16/10] w-full rounded-xl border border-separator bg-surface object-contain"
          />
          <div className="space-y-3">
            <LText label="Alt text: what the screen shows" value={current.alt} onChange={(alt) => update({ ...current, alt })} max={140} optionalEn />
            <div className="flex flex-wrap items-center gap-2">
              <p className="mr-auto text-sm text-muted" aria-live="polite">
                Screenshot {index + 1} of {value.length}
              </p>
              <Button size="sm" variant="ghost" isDisabled={index === 0} onPress={() => move(-1)}>
                ← Earlier
              </Button>
              <Button size="sm" variant="ghost" isDisabled={index === value.length - 1} onPress={() => move(1)}>
                Later →
              </Button>
              <RemoveButton what={`screenshot ${index + 1}`} onConfirm={remove} />
            </div>
          </div>
        </div>
      )}

      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Gallery thumbnails">
          {value.map((img, i) => (
            <li key={img.id}>
              <button
                type="button"
                onClick={() => setSelected(i)}
                aria-pressed={i === index}
                aria-label={`Show screenshot ${i + 1}${img.alt.en ? `: ${img.alt.en}` : ""}`}
                className={`block overflow-hidden rounded-lg border-2 transition-[border-color,transform] duration-150 ease-out active:scale-[0.97] ${
                  i === index ? "border-accent" : "border-transparent opacity-80 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail from /media */}
                <img src={`/media/${img.id}?s=thumb`} alt="" width={80} height={50} className="h-[50px] w-20 object-cover object-top" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Uploader
        label="Add screenshot"
        disabled={value.length >= 8}
        onDone={(img) => {
          onChange([...value, img]);
          setSelected(value.length); // show the new one
        }}
      />
    </section>
  );
}
