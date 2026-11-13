"use client";

import { AlertDialog, Button } from "@heroui/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { rollback } from "../../actions";

export function RollbackButton({ id, label = "Roll back" }: { id: string; label?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <>
      {error && (
        <span role="alert" className="mr-3 text-danger">
          {error}
        </span>
      )}
      <AlertDialog>
        <Button size="sm" variant="secondary">
          {label}
        </Button>
        <AlertDialog.Backdrop>
          <AlertDialog.Container>
            <AlertDialog.Dialog className="sm:max-w-[420px]">
              <AlertDialog.Header>
                <AlertDialog.Heading>{id === "builtin" ? "Restore the built-in content?" : "Make this version live?"}</AlertDialog.Heading>
              </AlertDialog.Header>
              <AlertDialog.Body>
                <p>It replaces the current draft and publishes immediately. The current live version stays in history.</p>
              </AlertDialog.Body>
              <AlertDialog.Footer>
                <Button slot="close" variant="tertiary">
                  Cancel
                </Button>
                <Button
                  slot="close"
                  onPress={async () => {
                    const r = await rollback(id);
                    setError(r.ok ? "" : r.error);
                    router.refresh();
                  }}
                >
                  {label}
                </Button>
              </AlertDialog.Footer>
            </AlertDialog.Dialog>
          </AlertDialog.Container>
        </AlertDialog.Backdrop>
      </AlertDialog>
    </>
  );
}
