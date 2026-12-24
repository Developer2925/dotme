"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "../icons";

const NAV: [string, string, IconName][] = [
  ["/admin", "Content", "content"],
  ["/admin/repos", "Repositories", "repos"],
  ["/admin/inbox", "Inbox", "inbox"],
  ["/admin/versions", "Versions", "versions"],
  ["/admin/settings", "Settings", "settings"],
];

export const navItem =
  "relative flex h-9 shrink-0 items-center gap-2.5 rounded-lg px-3 text-sm text-subtle transition-colors duration-150 hover:bg-surface hover:text-foreground";

/** The active page gets a surface step and a shu tick, as in the Figma admin kit. */
export function AdminNav({ unread }: { unread: number }) {
  const path = usePathname();
  return (
    <>
      {NAV.map(([href, label, icon]) => {
        const on = href === "/admin" ? path === href : path.startsWith(href);
        return (
          <li key={href}>
            <Link href={href} aria-current={on ? "page" : undefined} className={`${navItem} ${on ? "bg-surface font-medium text-foreground" : ""}`}>
              {on && <span aria-hidden className="absolute left-0 top-2.5 h-4 w-0.5 rounded-full bg-accent" />}
              <Icon name={icon} />
              {label}
              {href === "/admin/inbox" && unread > 0 && (
                <span className="ml-auto font-mono text-[11px] text-accent tabular-nums" aria-label={`${unread} unread`}>
                  {unread}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </>
  );
}
