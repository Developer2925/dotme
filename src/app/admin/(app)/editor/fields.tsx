"use client";

import { AlertDialog, Button, Description, Input, Label, ListBox, Select, TextArea, TextField } from "@heroui/react";
import type { IconKey } from "@/content/icon-keys";
import type { CustomField, Localized } from "@/lib/content/schema";

export const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().replaceAll("-", "").slice(0, 10)}`;

type LTextProps = { label: string; value: Localized; onChange: (v: Localized) => void; max: number; multiline?: boolean; optionalEn?: boolean };

/** EN and JA side by side (stacked on mobile). EN required; empty JA only warns. */
export function LText({ label, value, onChange, max, multiline, optionalEn }: LTextProps) {
  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      {(["en", "ja"] as const).map((lang) => (
        <TextField key={lang} value={value[lang]} onChange={(v) => onChange({ ...value, [lang]: v })} isRequired={lang === "en" && !optionalEn} maxLength={max}>
          <Label className="text-xs uppercase text-muted">
            <span className="sr-only">{label} </span>
            {lang}
          </Label>
          {multiline ? <TextArea rows={4} /> : <Input />}
          {lang === "ja" && !value.ja.trim() && <Description className="text-warning">Empty: the site shows the English text.</Description>}
        </TextField>
      ))}
    </fieldset>
  );
}

type TextProps = { label: string; value: string; onChange: (v: string) => void; max: number; type?: string };

export function Text({ label, value, onChange, max, type = "text" }: TextProps) {
  return (
    <TextField value={value} onChange={onChange} maxLength={max} type={type}>
      <Label>{label}</Label>
      <Input />
    </TextField>
  );
}

/** Comma-separated list, e.g. stack or match names. */
export function Tags({ label, value, onChange }: { label: string; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <TextField
      value={value.join(", ")}
      onChange={(v) =>
        onChange(
          v
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        )
      }
    >
      <Label>{label}</Label>
      <Input />
      <Description>Separate with commas.</Description>
    </TextField>
  );
}

type PickProps<T extends string> = { label: string; value: T; options: readonly T[]; onChange: (v: T) => void };

export function Pick<T extends string>({ label, value, options, onChange }: PickProps<T>) {
  return (
    <Select value={value} onChange={(k) => k != null && onChange(k as T)}>
      <Label>{label}</Label>
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {options.map((o) => (
            <ListBox.Item key={o} id={o} textValue={o}>
              {o}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

const NONE = "(none)";

export function IconPick({ value, onChange, keys, allowNone }: { value: IconKey | null; onChange: (v: IconKey | null) => void; keys: readonly IconKey[]; allowNone?: boolean }) {
  const options = allowNone ? [NONE, ...keys] : [...keys];
  return <Pick label="Icon" value={value ?? NONE} options={options} onChange={(k) => onChange(k === NONE ? null : (k as IconKey))} />;
}

/** Destructive actions always ask first. */
export function RemoveButton({ what, onConfirm }: { what: string; onConfirm: () => void }) {
  return (
    <AlertDialog>
      <Button size="sm" variant="danger-soft" aria-label={`Remove ${what}`}>
        Remove
      </Button>
      <AlertDialog.Backdrop>
        <AlertDialog.Container>
          <AlertDialog.Dialog className="sm:max-w-[400px]">
            <AlertDialog.Header>
              <AlertDialog.Heading>Remove {what}?</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>
              <p>It disappears from the draft. The live site changes only when you publish.</p>
            </AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="tertiary">
                Cancel
              </Button>
              <Button slot="close" variant="danger" onPress={onConfirm}>
                Remove
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}

type ItemListProps<T> = {
  title: string;
  items: T[];
  onChange: (items: T[]) => void;
  /** Omit when items are added some other way (e.g. by an uploader); the Add button is then hidden. */
  create?: () => T;
  name: (item: T) => string;
  render: (item: T, set: (next: T) => void) => React.ReactNode;
  max: number;
};

/** Cards with add / move up / move down / remove. */
export function ItemList<T>({ title, items, onChange, create, name, render, max }: ItemListProps<T>) {
  const move = (i: number, d: -1 | 1) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-base font-semibold">
          {title} <span className="text-sm font-normal text-muted">{items.length}/{max}</span>
        </h3>
        {create && (
          <Button size="sm" variant="secondary" isDisabled={items.length >= max} onPress={() => onChange([...items, create()])}>
            Add
          </Button>
        )}
      </div>
      {items.map((item, i) => {
        const label = name(item) || "Untitled";
        return (
          <article key={i} className="space-y-4 rounded-2xl border border-separator p-4">
            <header className="flex flex-wrap items-center gap-2">
              <h4 className="mr-auto font-medium">{label}</h4>
              <Button size="sm" variant="ghost" isIconOnly isDisabled={i === 0} onPress={() => move(i, -1)} aria-label={`Move ${label} up`}>
                ↑
              </Button>
              <Button size="sm" variant="ghost" isIconOnly isDisabled={i === items.length - 1} onPress={() => move(i, 1)} aria-label={`Move ${label} down`}>
                ↓
              </Button>
              <RemoveButton what={label} onConfirm={() => onChange(items.filter((_, j) => j !== i))} />
            </header>
            {render(item, (next) => onChange(items.map((x, j) => (j === i ? next : x))))}
          </article>
        );
      })}
    </section>
  );
}

export function LList({ label, value, onChange, max }: { label: string; value: Localized[]; onChange: (v: Localized[]) => void; max: number }) {
  return (
    <ItemList
      title={label}
      items={value}
      onChange={onChange}
      max={max}
      create={() => ({ en: "", ja: "" })}
      name={(v) => v.en.slice(0, 48)}
      render={(v, set) => <LText label="Text" value={v} onChange={set} max={400} multiline />}
    />
  );
}

const E = () => ({ en: "", ja: "" });
const KINDS = ["text", "link", "list"] as const;

/** Owner-defined fields: text, link or list. */
export function CustomFields({ value, onChange }: { value: CustomField[]; onChange: (v: CustomField[]) => void }) {
  return (
    <ItemList
      title="Custom fields"
      items={value}
      onChange={onChange}
      max={12}
      create={() => ({ id: newId("field"), label: E(), value: { kind: "text" as const, text: E() } })}
      name={(f) => f.label.en}
      render={(f, set) => {
        const v = f.value;
        return (
          <div className="space-y-4">
            <LText label="Label" value={f.label} onChange={(label) => set({ ...f, label })} max={60} />
            <Pick<(typeof KINDS)[number]>
              label="Type"
              value={v.kind}
              options={KINDS}
              onChange={(k) =>
                set({
                  ...f,
                  value: k === "link" ? { kind: "link", href: "https://", text: E() } : k === "list" ? { kind: "list", items: [] } : { kind: "text", text: E() },
                })
              }
            />
            {v.kind === "text" && <LText label="Value" value={v.text} onChange={(text) => set({ ...f, value: { kind: "text", text } })} max={600} multiline />}
            {v.kind === "link" && (
              <>
                <Text label="URL (https:// or mailto:)" value={v.href} onChange={(href) => set({ ...f, value: { ...v, href } })} max={300} />
                <LText label="Link text" value={v.text} onChange={(text) => set({ ...f, value: { ...v, text } })} max={120} />
              </>
            )}
            {v.kind === "list" && <LList label="Items" value={v.items} onChange={(items) => set({ ...f, value: { kind: "list", items } })} max={20} />}
          </div>
        );
      }}
    />
  );
}
