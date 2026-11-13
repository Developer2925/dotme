"use client";

import { Button, Input, Label, Modal, TextField } from "@heroui/react";
import { useState } from "react";
import { describeChanges, type Described } from "@/lib/content/describe";
import type { SiteContent } from "@/lib/content/schema";

type Props = { draft: SiteContent; published: SiteContent; onPublish: (note: string) => Promise<void>; disabled: boolean };

/** Shows exactly what will change on the live site before publishing. */
export function PublishDialog({ draft, published, onPublish, disabled }: Props) {
  const [note, setNote] = useState("");
  const changes = describeChanges(published, draft);
  return (
    <Modal>
      <Button isDisabled={disabled}>Publish</Button>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-2xl">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>
                Publish {changes.length} change{changes.length === 1 ? "" : "s"}?
              </Modal.Heading>
            </Modal.Header>
            <Modal.Body className="max-h-[60svh] space-y-3 overflow-y-auto">
              {changes.length === 0 && <p>The draft matches the live site.</p>}
              {changes.slice(0, 200).map((ch) => (
                <ChangeRow key={`${ch.trail.join("/")}:${ch.image?.after ?? ch.after}:${ch.image?.before ?? ch.before}`} ch={ch} />
              ))}
              {changes.length > 200 && <p className="text-sm text-muted">…and {changes.length - 200} more.</p>}
              <TextField value={note} onChange={setNote} maxLength={200}>
                <Label>Note (optional)</Label>
                <Input variant="secondary" placeholder="What changed?" />
              </TextField>
            </Modal.Body>
            <Modal.Footer>
              <Button slot="close" variant="tertiary">
                Cancel
              </Button>
              <Button slot="close" isDisabled={changes.length === 0} onPress={() => onPublish(note)}>
                Publish now
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}

const BADGE = { added: "New", removed: "Removed", changed: "Changed" } as const;

function Thumb({ id, tone }: { id: string | null; tone: "before" | "after" }) {
  const ring = tone === "before" ? "opacity-60 ring-danger" : "ring-success";
  return id ? (
    // eslint-disable-next-line @next/next/no-img-element -- admin-only preview of a draft image; next/image can't reach draft-only media
    <img src={`/media/${id}?s=thumb`} alt="" className={`h-20 w-32 rounded-md object-cover object-top ring-2 ${ring}`} />
  ) : (
    <span className="grid h-20 w-32 place-items-center rounded-md border border-dashed border-separator text-xs text-muted">none</span>
  );
}

function ChangeRow({ ch }: { ch: Described }) {
  const whole = !ch.image && ch.before === "" && ch.after === "" && ch.kind !== "changed"; // a whole item added or removed
  return (
    <div className="rounded-lg border border-separator p-3 text-sm">
      <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
        {ch.trail.map((t, i) => (
          <span key={i} className={i === ch.trail.length - 1 ? "font-medium text-foreground" : ""}>
            {i > 0 && <span aria-hidden="true"> › </span>}
            {t}
          </span>
        ))}
        <span className="ml-auto rounded-full border border-separator px-2 py-0.5">{BADGE[ch.kind]}</span>
      </p>
      {ch.image ? (
        <div className="mt-2 flex items-center gap-3">
          <Thumb id={ch.image.before} tone="before" />
          <span aria-hidden="true">→</span>
          <Thumb id={ch.image.after} tone="after" />
        </div>
      ) : (
        !whole && (
          <>
            <p className="mt-1 text-danger line-through">{ch.before || "—"}</p>
            <p className="text-success">{ch.after || "—"}</p>
          </>
        )
      )}
    </div>
  );
}
