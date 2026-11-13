"use client";

import { Button, Switch } from "@heroui/react";
import { removeRepo, setShowName } from "./actions";

export function RepoRow({ id, name, isPrivate, showName }: { id: number; name: string; isPrivate: boolean; showName: boolean }) {
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-xl border border-separator p-3">
      <span className="font-mono text-sm">{name}</span>
      {isPrivate && <span className="text-xs text-muted">private</span>}
      <span className="ml-auto flex items-center gap-4">
        {isPrivate && (
          <Switch isSelected={showName} onChange={(v) => setShowName(id, v)}>
            <Switch.Content>
              <Switch.Control>
                <Switch.Thumb />
              </Switch.Control>
              Show name on site
            </Switch.Content>
          </Switch>
        )}
        <Button size="sm" variant="danger-soft" onPress={() => removeRepo(id)}>
          Stop tracking
        </Button>
      </span>
    </li>
  );
}
