"use client";

import { AlertDialog, Button } from "@heroui/react";
import { useState } from "react";
import { cleanupImages } from "../../actions";

export function CleanupButton() {
  const [msg, setMsg] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-3 pt-4">
      <AlertDialog>
        <Button size="sm" variant="secondary">
          Clean up unused images
        </Button>
        <AlertDialog.Backdrop>
          <AlertDialog.Container>
            <AlertDialog.Dialog className="sm:max-w-[420px]">
              <AlertDialog.Header>
                <AlertDialog.Heading>Delete unused images?</AlertDialog.Heading>
              </AlertDialog.Header>
              <AlertDialog.Body>
                <p>
                  Deletes uploaded images that neither the draft nor the last 10 published versions use, if they were uploaded more than a day ago. This
                  can&apos;t be undone.
                </p>
              </AlertDialog.Body>
              <AlertDialog.Footer>
                <Button slot="close" variant="tertiary">
                  Cancel
                </Button>
                <Button
                  slot="close"
                  variant="danger"
                  onPress={async () => {
                    const r = await cleanupImages();
                    setMsg(r.ok ? `Deleted ${r.data.deleted} image${r.data.deleted === 1 ? "" : "s"}.` : r.error);
                  }}
                >
                  Delete
                </Button>
              </AlertDialog.Footer>
            </AlertDialog.Dialog>
          </AlertDialog.Container>
        </AlertDialog.Backdrop>
      </AlertDialog>
      <p aria-live="polite" className="text-sm text-muted">
        {msg}
      </p>
    </div>
  );
}
