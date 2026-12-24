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
      <span
        className="ml-auto text-xs text-muted"
        title="Connect another method first"
      >
        Only sign-in method
      </span>
    );
  return (
    <Modal>
      <Button size="sm" variant="ghost" className="ml-auto">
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
              <p>
                {NAME[s.provider]} will no longer sign in to the manager, and
                its open sessions end now.
              </p>
              {s.current && (
                <p>This is your current session, so you will be signed out.</p>
              )}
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
              <Button
                variant="danger"
                onPress={async () =>
                  setError((await disconnectProvider(s.provider)).error ?? "")
                }
              >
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
  const current = statuses.find((s) => s.current);
  return (
    <div className="space-y-10">
      <section aria-labelledby="sign-in-methods" className="space-y-3">
        <h2 id="sign-in-methods" className="text-[15px] font-medium">
          Sign-in methods
        </h2>
        <ul className="divide-y divide-separator overflow-hidden rounded-xl border border-separator">
          {statuses.map((s) => (
            <li
              key={s.provider}
              className="flex flex-wrap items-center gap-3 px-4 py-3.5"
            >
              <ProviderIcon provider={s.provider} />
              <span className="font-medium">{NAME[s.provider]}</span>
              {s.connected ? (
                <span className="inline-flex items-center gap-1.5 text-sm text-subtle">
                  <span aria-hidden className="size-1.5 rounded-full bg-kin" />
                  {s.current ? "Connected · this session" : "Connected"}
                </span>
              ) : (
                <span className="text-sm text-muted">
                  {s.configured ? "Not connected" : "Not set up on the server"}
                </span>
              )}
              {s.connected && <Disconnect s={s} />}
              {!s.connected && s.configured && (
                <form
                  action={connectProvider.bind(null, s.provider)}
                  className="ml-auto"
                >
                  <Button type="submit" size="sm" variant="secondary">
                    Connect {NAME[s.provider]}
                  </Button>
                </form>
              )}
            </li>
          ))}
        </ul>
        <p className="text-sm text-subtle">
          Connecting signs you in once with that provider. Only the owner&apos;s
          account is accepted.
        </p>
      </section>

      <section aria-labelledby="session" className="space-y-3">
        <h2 id="session" className="text-[15px] font-medium">
          Session
        </h2>
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-separator px-4 py-3.5">
          {current && <ProviderIcon provider={current.provider} />}
          <span className="mr-auto text-sm">
            {current ? `Signed in with ${NAME[current.provider]}` : "Signed in"}
          </span>
          <Modal>
            <Button variant="secondary">Sign out</Button>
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
        </div>
      </section>
    </div>
  );
}
