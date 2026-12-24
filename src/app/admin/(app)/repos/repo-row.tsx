"use client";

import { Button, Switch } from "@heroui/react";
import { Icon } from "../../icons";
import { removeRepo, setShowName } from "./actions";

export function RepoRow({ id, name, isPrivate, showName }: { id: number; name: string; isPrivate: boolean; showName: boolean }) {
  return (
    <li className="flex flex-wrap items-center gap-4 px-4 py-3.5">
      <span className="font-mono text-sm font-medium">{name}</span>
      {isPrivate && (
        <span className="inline-flex items-center gap-1 rounded border border-separator px-1.5 py-0.5 font-mono text-[11px] text-muted">
          <Icon name="lock" className="size-3" />
          private
        </span>
      )}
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
        <Button size="sm" variant="ghost" onPress={() => removeRepo(id)}>
          <Icon name="trash" />
          Stop tracking
        </Button>
      </span>
    </li>
  );
}
