"use client";

import { AlertDialog, Button, Description, Input, Label, ListBox, Select, TextArea, TextField } from "@heroui/react";
import { MotionConfig, Reorder, useDragControls } from "motion/react";
import { useId, useState } from "react";
import type { CustomField, Localized } from "@/lib/content/schema";
import { Icon } from "../../icons";
import { applyOrder, fitKeys, moveKey, newKey } from "./list-keys";
import { commitDraft, removeLast, typeDraft, type TagState } from "./tags";

export const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().replaceAll("-", "").slice(0, 10)}`;

type LTextProps = { label: string; value: Localized; onChange: (v: Localized) => void; max: number; multiline?: boolean; optionalEn?: boolean };

/** EN and JA side by side (stacked on mobile). EN required; empty JA only warns. */
export function LText({ label, value, onChange, max, multiline, optionalEn }: LTextProps) {
  return (
    <fieldset className="grid gap-x-3 gap-y-2 sm:grid-cols-2">
      <legend className="mb-2 flex w-full items-baseline justify-between gap-4">
        <span className="text-sm font-medium text-subtle">{label}</span>
        <span className="font-mono text-[11px] text-muted">
          EN {value.en.length} · JA {value.ja.length} / {max}
        </span>
      </legend>
      {(["en", "ja"] as const).map((lang) => (
        <TextField key={lang} value={value[lang]} onChange={(v) => onChange({ ...value, [lang]: v })} isRequired={lang === "en" && !optionalEn} maxLength={max}>
          <Label className="font-mono text-[11px] uppercase text-muted">
            <span className="sr-only">{label} </span>
            {lang}
          </Label>
          {multiline ? <TextArea rows={4} /> : <Input />}
          {lang === "ja" && !value.ja.trim() && <Description className="text-kin">Empty: the site shows the English text.</Description>}
        </TextField>
      ))}
    </fieldset>
  );
}

type TextProps = { label: string; value: string; onChange: (v: string) => void; max: number; type?: string };

export function Text({ label, value, onChange, max, type = "text" }: TextProps) {
  return (
    <TextField value={value} onChange={onChange} maxLength={max} type={type}>
      <div className="flex items-baseline justify-between gap-2">
        <Label>{label}</Label>
        <span className="font-mono text-[11px] text-muted tabular-nums">
          {value.length} / {max}
        </span>
      </div>
      <Input />
    </TextField>
  );
}

/**
 * Chip input, e.g. stack or match names. The typed text lives in its own state: rebuilding the box from the parsed
 * list on every keystroke swallowed commas and trailing spaces.
 */
export function Tags({ label, value, onChange }: { label: string; value: string[]; onChange: (v: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const id = useId();
  const apply = (s: TagState) => {
    if (s.tags !== value) onChange(s.tags);
    setDraft(s.draft);
  };
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-sm font-medium text-muted">
          {label}
        </label>
        <span className="font-mono text-xs text-muted">{value.length === 1 ? "1 tag" : `${value.length} tags`}</span>
      </div>
      <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-separator bg-surface px-2 py-1.5 transition-colors duration-150 focus-within:border-accent">
        {value.map((t) => (
          <span key={t} className="inline-flex h-6 items-center gap-1 rounded-md bg-surface-secondary pl-2 pr-1 text-sm">
            {t}
            <button
              type="button"
              aria-label={`Remove ${t}`}
              onClick={() => onChange(value.filter((x) => x !== t))}
              className="grid size-5 place-items-center rounded text-muted transition-colors duration-150 hover:text-foreground"
            >
              <Icon name="x" className="size-3" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          onChange={(e) => apply(typeDraft(value, e.target.value))}
          onBlur={() => apply(commitDraft(value, draft))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              apply(commitDraft(value, draft));
            } else if (e.key === "Backspace" && !draft && value.length) onChange(removeLast(value));
          }}
          aria-describedby={`${id}-hint`}
          className="h-7 min-w-32 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted"
          placeholder={value.length ? "" : "Type, then comma or Enter"}
        />
      </div>
      <p id={`${id}-hint`} className="text-xs text-muted">
        Comma or Enter adds a tag. Backspace on empty removes the last one.
      </p>
    </div>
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

/** Destructive actions always ask first. */
export function RemoveButton({ what, onConfirm }: { what: string; onConfirm: () => void }) {
  return (
    <AlertDialog>
      <Button size="sm" variant="ghost" isIconOnly aria-label={`Remove ${what}`} className="text-muted hover:text-danger">
        <Icon name="trash" />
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
  /** One quiet line under the name; cards that have one start collapsed. */
  meta?: (item: T) => string;
};

/** Cards with add / drag or move up and down / remove. Cards with a `meta` line start collapsed. */
export function ItemList<T>({ title, items, onChange, create, name, render, max, meta }: ItemListProps<T>) {
  const [keys, setKeys] = useState<string[]>([]);
  const [toggled, setToggled] = useState<ReadonlySet<string>>(new Set());
  const k = fitKeys(keys, items.length);
  if (k !== keys) setKeys(k);
  const toggle = (key: string) =>
    setToggled((t) => {
      const n = new Set(t);
      if (!n.delete(key)) n.add(key);
      return n;
    });
  const add = () => {
    if (!create) return;
    const key = newKey();
    setKeys([...k, key]);
    if (meta) toggle(key);
    onChange([...items, create()]);
  };
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-sm font-medium text-subtle">
          {title} <span className="ml-1 font-mono text-[11px] font-normal text-muted">{items.length} / {max}</span>
        </h3>
        <div className="flex items-center gap-3">
          {items.length > 1 && <span className="hidden text-xs text-muted sm:inline">Drag the handle to reorder</span>}
          {create && (
            <Button size="sm" variant="secondary" isDisabled={items.length >= max} onPress={add}>
              <Icon name="plus" />
              Add
            </Button>
          )}
        </div>
      </div>
      <MotionConfig reducedMotion="user">
        <Reorder.Group
          as="div"
          axis="y"
          values={k}
          onReorder={(order: string[]) => {
            onChange(applyOrder(items, k, order));
            setKeys(order);
          }}
          className="space-y-3"
        >
          {items.map((item, i) => (
            <Card
              key={k[i]}
              id={k[i]}
              label={name(item) || "Untitled"}
              meta={meta?.(item)}
              open={meta ? toggled.has(k[i]) : !toggled.has(k[i])}
              onToggle={() => toggle(k[i])}
              first={i === 0}
              last={i === items.length - 1}
              onMove={(d) => {
                onChange(moveKey(items, i, d));
                setKeys(moveKey(k, i, d));
              }}
              onRemove={() => {
                onChange(items.filter((_, j) => j !== i));
                setKeys(k.filter((_, j) => j !== i));
              }}
            >
              {render(item, (next) => onChange(items.map((x, j) => (j === i ? next : x))))}
            </Card>
          ))}
        </Reorder.Group>
      </MotionConfig>
    </section>
  );
}

type CardProps = {
  id: string;
  label: string;
  meta?: string;
  open: boolean;
  onToggle: () => void;
  first: boolean;
  last: boolean;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
  children: React.ReactNode;
};

function Card({ id, label, meta, open, onToggle, first, last, onMove, onRemove, children }: CardProps) {
  const controls = useDragControls();
  const body = useId();
  return (
    <Reorder.Item
      as="article"
      value={id}
      layout="position"
      dragListener={false}
      dragControls={controls}
      whileDrag={{ scale: 1.01, boxShadow: "0 12px 32px -12px rgb(0 0 0 / 0.45)" }}
      className="relative rounded-xl border border-separator bg-background"
    >
      <header className="flex items-center gap-1 p-2 pr-3 md:p-3">
        <button
          type="button"
          aria-hidden
          tabIndex={-1}
          onPointerDown={(e) => controls.start(e)}
          className="grid size-9 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-foreground active:cursor-grabbing"
        >
          <Icon name="grip" />
        </button>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={body}
          onClick={onToggle}
          className="mr-auto flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1 py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Icon name="down" className={`size-4 shrink-0 text-muted transition-transform duration-200 ${open ? "" : "-rotate-90"}`} />
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-medium">{label}</span>
            {meta && <span className="block truncate font-mono text-[11px] text-muted">{meta}</span>}
          </span>
        </button>
        <Button size="sm" variant="ghost" isIconOnly isDisabled={first} onPress={() => onMove(-1)} aria-label={`Move ${label} up`}>
          <Icon name="up" />
        </Button>
        <Button size="sm" variant="ghost" isIconOnly isDisabled={last} onPress={() => onMove(1)} aria-label={`Move ${label} down`}>
          <Icon name="down" />
        </Button>
        <RemoveButton what={label} onConfirm={onRemove} />
      </header>
      {open && (
        <div id={body} className="space-y-5 border-t border-separator p-4 md:p-5">
          {children}
        </div>
      )}
    </Reorder.Item>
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
