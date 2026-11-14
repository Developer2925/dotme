"use client";

import { Button, Description, Input, Label, Switch, TextField } from "@heroui/react";
import { useEffect, useRef, useState } from "react";
import { IconGlyph } from "@/components/icon-glyph";
import type { Glyph } from "@/lib/content/icons";
import { iconPreview, searchIcons, type IconHit } from "../../icons-actions";
import { upload } from "./images";

const Swatch = ({ icon, className = "size-6" }: { icon: Glyph | null; className?: string }) =>
  icon ? <IconGlyph icon={icon} className={className} /> : <span aria-hidden className={className} />;

const COLOR = "color:";
const withColor = (ref: string, on: boolean) => (on ? COLOR : "") + (ref.startsWith(COLOR) ? ref.slice(COLOR.length) : ref);

/**
 * Icon for a tool chip, skill or social link: live search over the 7,600+ installed brand icons, or upload your own
 * (PNG/WebP with a transparent background: icons are drawn in the text colour from the image's transparency).
 */
export function IconField({ value, onChange, allowNone }: { value: string | null; onChange: (v: string | null) => void; allowNone?: boolean }) {
  const [preview, setPreview] = useState<Glyph | null>(null);
  const color = !!value?.startsWith(COLOR);
  // colour choice while nothing is picked yet; once an icon is set, the value's own prefix decides
  const [colorWanted, setColorWanted] = useState(color);
  const inColor = value ? color : colorWanted;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<IconHit[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    if (value) iconPreview(value).then((m) => live && setPreview(m));
    else setPreview(null);
    return () => {
      live = false;
    };
  }, [value]);

  useEffect(() => {
    if (!open) return;
    let live = true;
    const t = setTimeout(() => searchIcons(query).then((h) => live && setHits(h)), 200);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [query, open]);

  const choose = (v: string | null) => {
    onChange(v && withColor(v, inColor));
    setOpen(false);
    setQuery("");
  };

  const takeFile = async (f?: File) => {
    if (!f) return;
    setError("");
    setBusy(true);
    try {
      const img = await upload(f, () => {});
      choose(`img:${img.id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (file.current) file.current.value = "";
    }
  };

  const setColor = (on: boolean) => {
    setColorWanted(on);
    if (value) onChange(withColor(value, on));
  };

  const base = value && withColor(value, false);
  const name = !base ? "No icon" : base.startsWith("img:") ? "Uploaded icon" : base;
  return (
    <div className="space-y-2">
      <span className="text-sm font-medium">Icon</span>
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-lg border border-separator">
          <Swatch icon={preview} />
        </span>
        <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted">{name}</span>
        <Button size="sm" variant="secondary" onPress={() => setOpen(!open)} aria-expanded={open}>
          {open ? "Close" : "Change"}
        </Button>
      </div>
      {open && (
        <div className="space-y-3 rounded-xl border border-separator p-3">
          <Switch isSelected={inColor} onChange={setColor}>
            <Switch.Content>
              <Switch.Control>
                <Switch.Thumb />
              </Switch.Control>
              Full colour
            </Switch.Content>
          </Switch>
          <TextField value={query} onChange={setQuery} maxLength={40} autoFocus>
            <Label>Search icons</Label>
            <Input variant="secondary" placeholder="react, postgres, figma…" />
          </TextField>
          {query.trim() && (
            <ul className="custom-scrollbar grid max-h-64 grid-cols-4 gap-1 overflow-y-auto pr-1 sm:grid-cols-6" aria-label="Icon results">
              {hits.map((h) => (
                <li key={h.ref}>
                  <button
                    type="button"
                    title={h.title}
                    aria-label={h.title}
                    onClick={() => choose(h.ref)}
                    className={`grid w-full place-items-center gap-1 rounded-lg p-2 text-[10px] transition-colors duration-150 hover:bg-surface ${h.ref === base ? "bg-surface ring-1 ring-accent ring-inset" : ""}`}
                  >
                    <Swatch icon={inColor ? h.color : h.mono} />
                    <span className="w-full truncate text-center text-muted">{h.title}</span>
                  </button>
                </li>
              ))}
              {hits.length === 0 && <li className="col-span-full p-2 text-sm text-muted">No icons match.</li>}
            </ul>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <input ref={file} type="file" accept="image/png,image/webp" hidden onChange={(e) => takeFile(e.target.files?.[0])} />
            <Button size="sm" variant="tertiary" isDisabled={busy} onPress={() => file.current?.click()}>
              {busy ? "Uploading…" : "Upload icon"}
            </Button>
            {allowNone && value && (
              <Button size="sm" variant="tertiary" onPress={() => choose(null)}>
                No icon
              </Button>
            )}
          </div>
          <Description>
            Upload a PNG or WebP with a transparent background. Without “Full colour” it is drawn in the text colour.
          </Description>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
