"use client";

import { Button, ComboBox, Input, Label, ListBox } from "@heroui/react";
import { useActionState, useEffect, useState } from "react";
import type { OwnedRepo } from "@/lib/repos/github";
import { addRepo } from "./actions";

const ago = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const pushed = (iso: string | null) => {
  if (!iso) return "";
  const days = Math.round((new Date(iso).getTime() - Date.now()) / 86_400_000);
  if (Math.abs(days) < 30) return ago.format(days, "day");
  return Math.abs(days) < 365 ? ago.format(Math.round(days / 30), "month") : ago.format(Math.round(days / 365), "year");
};

/** Search your Developer2925 repositories; the server re-checks ownership on submit. */
export function AddRepoForm({ suggestions }: { suggestions: OwnedRepo[] }) {
  const [error, action, pending] = useActionState(addRepo, null);
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState(false);

  // clear the field after a successful add
  useEffect(() => {
    if (submitted && !pending && error === null) setQuery("");
  }, [submitted, pending, error]);

  return (
    <form action={action} onSubmit={() => setSubmitted(true)} className="flex flex-wrap items-end gap-3">
      <ComboBox allowsCustomValue inputValue={query} onInputChange={setQuery} className="w-full max-w-md">
        <Label>Repository (Developer2925/…)</Label>
        <ComboBox.InputGroup>
          <Input placeholder={suggestions.length ? "Search your repositories" : "dotme"} maxLength={100} />
          <ComboBox.Trigger />
        </ComboBox.InputGroup>
        <ComboBox.Popover>
          <ListBox renderEmptyState={() => <p className="p-3 text-sm text-muted">No matching repository. Press Track to look it up anyway.</p>}>
            {suggestions.map((r) => (
              <ListBox.Item key={r.id} id={r.name} textValue={r.name}>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-sm">{r.name}</span>
                    {r.private && <span className="rounded-full border border-separator px-1.5 text-[10px] uppercase text-muted">private</span>}
                    <span className="ml-auto text-xs text-muted">{pushed(r.pushedAt)}</span>
                  </span>
                  {r.description && <span className="truncate text-xs text-muted">{r.description}</span>}
                </span>
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </ComboBox.Popover>
      </ComboBox>
      {/* the typed or picked name is what gets submitted */}
      <input type="hidden" name="name" value={query.trim()} />
      <Button type="submit" isDisabled={pending || !query.trim()}>
        Track
      </Button>
      {error && (
        <p role="alert" className="w-full text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
