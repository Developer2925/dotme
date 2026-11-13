import { Button, Input, Label, TextField } from "../../ui";
import { requireAdminPage } from "@/lib/admin/require-admin";
import { RETENTION, listMessages } from "@/lib/inbox";
import { getDb } from "@/lib/mongo";
import { purge, removeMessage, toggleRead } from "./actions";

export const dynamic = "force-dynamic";

export default async function Inbox() {
  await requireAdminPage();
  const db = getDb();
  if (!db) return <p>Messages need MongoDB (MONGODB_URI).</p>;
  const list = await listMessages(await db);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Inbox</h1>
      <form action={purge} className="flex flex-wrap items-end gap-3">
        <TextField name="days" type="number" defaultValue={String(RETENTION.default)}>
          <Label>Delete messages older than (days)</Label>
          <Input min={RETENTION.min} max={RETENTION.max} />
        </TextField>
        <Button type="submit" variant="danger">
          Delete old messages
        </Button>
      </form>
      {list.length === 0 && <p className="text-muted">No messages.</p>}
      <ul className="space-y-3">
        {list.map((m) => (
          <li key={m.id} className={`rounded-xl border p-4 ${m.read ? "border-separator" : "border-accent"}`}>
            <div className="flex flex-wrap items-baseline gap-x-3 text-sm">
              <strong>{m.name}</strong>
              <a href={`mailto:${m.email}`} className="underline">
                {m.email}
              </a>
              <time className="ml-auto text-muted">
                {m.createdAt.toLocaleString("en-GB", { timeZone: "Asia/Tokyo" })} JST · {m.locale}
              </time>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm">{m.message}</p>
            <div className="mt-3 flex gap-2">
              <form action={toggleRead.bind(null, m.id, !m.read)}>
                <Button size="sm" type="submit" variant="tertiary">
                  {m.read ? "Mark unread" : "Mark read"}
                </Button>
              </form>
              <form action={removeMessage.bind(null, m.id)}>
                <Button size="sm" type="submit" variant="danger-soft">
                  Delete
                </Button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
