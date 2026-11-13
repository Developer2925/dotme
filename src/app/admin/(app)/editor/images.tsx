"use client";

import { Button, Description, ProgressBar } from "@heroui/react";
import { useRef, useState } from "react";
import type { ImageRef } from "@/lib/content/schema";
import { ItemList, LText, RemoveButton } from "./fields";

const ACCEPT = ["image/jpeg", "image/png", "image/webp"];
const MAX = 8 * 1024 * 1024;
const MESSAGES: Record<number, string> = {
  403: "Your session expired. Sign in again.",
  413: "That file is larger than 8 MB.",
  415: "Only JPEG, PNG or WebP screenshots can be uploaded.",
  503: "Image storage is unavailable. Try again.",
};

/** XHR rather than fetch: it reports upload progress. */
function upload(file: File, onProgress: (p: number) => void): Promise<ImageRef> {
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
        <Description>or drop a JPEG, PNG or WebP here (max 8 MB)</Description>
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

export function GalleryField({ value, onChange }: { value: ImageRef[]; onChange: (v: ImageRef[]) => void }) {
  return (
    <section className="space-y-3">
      <ItemList
        title="Gallery (case-study page)"
        items={value}
        max={8}
        onChange={onChange}
        name={(img) => img.alt.en || "Screenshot"}
        render={(img, set) => <Preview img={img} onChange={set} />}
      />
      <Uploader label="Add screenshot" disabled={value.length >= 8} onDone={(img) => onChange([...value, img])} />
    </section>
  );
}
