"use client";

import { Button, Modal } from "@heroui/react";
import type { ProviderStatus } from "@/lib/admin/providers";
import { useState } from "react";
import { connectProvider, disconnectProvider, signOutAdmin } from "./actions";
import { ProviderIcon } from "./provider-icon";

const NAME = { google: "Google", github: "GitHub" } as const;

function Disconnect({ s }: { s: ProviderStatus }) {
  const [error, setError] = useState("");
  if (!s.removable)
    return (
      <span className="ml-auto text-xs text-muted" title="Connect another method first">
        Only sign-in method
      </span>
    );
  return (
    <Modal>
      <Button size="sm" variant="danger-soft" className="ml-auto">
        Disconnect
      </Button>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-sm">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Disconnect {NAME[s.provider]}?</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="space-y-2">
              <p>{NAME[s.provider]} will no longer sign in to the manager, and its open sessions end now.</p>
              {s.current && <p>This is your current session, so you will be signed out.</p>}
              {error && (
                <p role="alert" className="text-sm text-danger">
                  {error}
                </p>
              )}
            </Modal.Body>
            <Modal.Footer>
              <Button slot="close" variant="tertiary">
                Cancel
              </Button>
              <Button variant="danger" onPress={async () => setError((await disconnectProvider(s.provider)).error ?? "")}>
                Disconnect
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}

export function SettingsView({ statuses }: { statuses: ProviderStatus[] }) {
  return (
    <>
      <section aria-labelledby="sign-in-methods" className="space-y-3">
        <h2 id="sign-in-methods" className="text-sm font-medium text-muted">
          Sign-in methods
        </h2>
        <ul className="space-y-2">
          {statuses.map((s) => (
            <li key={s.provider} className="flex flex-wrap items-center gap-3 rounded-xl border border-separator p-3">
              <ProviderIcon provider={s.provider} />
              <span className="font-medium">{NAME[s.provider]}</span>
              {s.connected ? (
                <span className="text-sm text-success">{s.current ? "Authenticated · this session" : "Connected"}</span>
              ) : (
                <span className="text-sm text-muted">{s.configured ? "Not connected" : "Not set up on the server"}</span>
              )}
              {s.connected && <Disconnect s={s} />}
              {!s.connected && s.configured && (
                <form action={connectProvider.bind(null, s.provider)} className="ml-auto">
                  <Button type="submit" size="sm" variant="secondary">
                    Connect {NAME[s.provider]}
                  </Button>
                </form>
              )}
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted">Connecting signs you in once with that provider. Only the owner&apos;s account is accepted.</p>
      </section>

      <section aria-labelledby="session" className="space-y-3">
        <h2 id="session" className="text-sm font-medium text-muted">
          Session
        </h2>
        <Modal>
          <Button variant="danger-soft">Sign out</Button>
          <Modal.Backdrop>
            <Modal.Container>
              <Modal.Dialog className="sm:max-w-sm">
                <Modal.CloseTrigger />
                <Modal.Header>
                  <Modal.Heading>Sign out?</Modal.Heading>
                </Modal.Header>
                <Modal.Body>
                  <p>You will need to sign in again to manage the site.</p>
                </Modal.Body>
                <Modal.Footer>
                  <Button slot="close" variant="tertiary">
                    Cancel
                  </Button>
                  <Button variant="danger" onPress={() => signOutAdmin()}>
                    Sign out
                  </Button>
                </Modal.Footer>
              </Modal.Dialog>
            </Modal.Container>
          </Modal.Backdrop>
        </Modal>
      </section>
    </>
  );
}
