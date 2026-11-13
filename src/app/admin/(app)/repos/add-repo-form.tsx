"use client";

import { Button, Input, Label, TextField } from "@heroui/react";
import { useActionState } from "react";
import { addRepo } from "./actions";

export function AddRepoForm() {
  const [error, action, pending] = useActionState(addRepo, null);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <TextField name="name" isRequired maxLength={100}>
        <Label>Repository (Developer2925/…)</Label>
        <Input placeholder="dotme" />
      </TextField>
      <Button type="submit" isDisabled={pending}>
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
