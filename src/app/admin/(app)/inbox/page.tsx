import Link from "next/link";
import { Button, Input, Label, TextField } from "../../ui";
import { requireAdminPage } from "@/lib/admin/require-admin";
import { RETENTION, listMessages } from "@/lib/inbox";
import { getDb } from "@/lib/mongo";
import { Icon } from "../../icons";
import { PageHeader } from "../page-header";
import { purge, removeMessage, toggleRead } from "./actions";

export const dynamic = "force-dynamic";

const jst = (d: Date) => d.toLocaleString("en-GB", { timeZone: "Asia/Tokyo", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function Inbox({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  await requireAdminPage();
  const db = getDb();
  if (!db) return <p className="py-8">Messages need MongoDB (MONGODB_URI).</p>;
  const list = await listMessages(await db);
  const { m } = await searchParams;
  // only ids from the loaded list can be opened
  const open = list.find((x) => x.id === m) ?? list[0];
  const unread = list.filter((x) => !x.read).length;
  return (
    <div className="[&>:not(header)]:max-w-6xl">
      <PageHeader title="Inbox" sub={list.length ? `${list.length} messages · ${unread} unread` : undefined}>
        <form action={purge} className="flex items-end gap-2">
          <TextField name="days" type="number" defaultValue={String(RETENTION.default)} className="w-44">
            <Label className="text-xs text-subtle">Delete older than (days)</Label>
            <Input min={RETENTION.min} max={RETENTION.max} />
          </TextField>
          <Button type="submit" variant="danger-soft">
            Delete old messages
          </Button>
        </form>
      </PageHeader>
      {!open ? (
        <p className="rounded-xl border border-dashed border-separator p-6 text-sm text-subtle">No messages yet. Messages from the contact form land here.</p>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[22rem_1fr]">
          <ul className="divide-y divide-separator overflow-hidden rounded-xl border border-separator">
            {list.map((x) => (
              <li key={x.id}>
                <Link
                  href={`/admin/inbox?m=${x.id}`}
                  aria-current={x.id === open.id ? "true" : undefined}
                  className={`flex gap-2.5 px-4 py-3.5 transition-colors duration-150 hover:bg-surface ${x.id === open.id ? "bg-surface" : ""}`}
                >
                  <span aria-hidden className={`mt-2 size-1.5 shrink-0 rounded-full ${x.read ? "" : "bg-accent"}`} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className={`truncate text-sm ${x.read ? "" : "font-medium"}`}>{x.name}</span>
                      <time className="shrink-0 font-mono text-[11px] text-muted">{jst(x.createdAt)}</time>
                    </span>
                    <span className="mt-1 line-clamp-2 text-sm text-muted">{x.message}</span>
                  </span>
                  {!x.read && <span className="sr-only">Unread</span>}
                </Link>
              </li>
            ))}
          </ul>
          <article className="rounded-xl border border-separator p-6 md:p-7">
            <header className="flex flex-wrap items-start gap-3 border-b border-separator pb-5">
              <div className="mr-auto min-w-0">
                <h2 className="text-lg font-medium">{open.name}</h2>
                <a href={`mailto:${open.email}`} className="font-mono text-xs text-subtle underline-offset-4 hover:underline">
                  {open.email}
                </a>
              </div>
              <time className="font-mono text-xs text-muted">
                {open.createdAt.toLocaleString("en-GB", { timeZone: "Asia/Tokyo" })} JST · {open.locale}
              </time>
            </header>
            <p className="mt-5 whitespace-pre-wrap text-sm leading-relaxed">{open.message}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <a
                href={`mailto:${open.email}`}
                className="flex h-9 items-center gap-1.5 rounded-lg border border-separator bg-surface px-3.5 text-sm font-medium transition-colors duration-150 hover:bg-surface-secondary"
              >
                <Icon name="mail" />
                Reply by email
              </a>
              <form action={toggleRead.bind(null, open.id, !open.read)}>
                <Button type="submit" variant="ghost">
                  {open.read ? "Mark unread" : "Mark read"}
                </Button>
              </form>
              <form action={removeMessage.bind(null, open.id)}>
                <Button type="submit" variant="ghost">
                  <Icon name="trash" />
                  Delete
                </Button>
              </form>
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
