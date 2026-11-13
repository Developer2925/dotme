"use client";

import { Button, Input, Label, Modal, TextField } from "@heroui/react";
import { useState } from "react";
import { diffPaths } from "@/lib/content/diff";
import type { SiteContent } from "@/lib/content/schema";

type Props = { draft: SiteContent; published: SiteContent; onPublish: (note: string) => Promise<void>; disabled: boolean };

/** Shows exactly what will change on the live site before publishing. */
export function PublishDialog({ draft, published, onPublish, disabled }: Props) {
  const [note, setNote] = useState("");
  const changes = diffPaths(published, draft);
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
                <div key={ch.path} className="rounded-lg border border-separator p-3 text-sm">
                  <p className="font-mono text-xs text-muted">{ch.path}</p>
                  <p className="mt-1 text-danger line-through">{ch.before || "—"}</p>
                  <p className="text-success">{ch.after || "—"}</p>
                </div>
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
