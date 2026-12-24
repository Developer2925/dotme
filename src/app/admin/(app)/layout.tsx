import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/require-admin";
import { countUnread } from "@/lib/inbox";
import { getDb } from "@/lib/mongo";
import mark from "@/app/icon.png";
import { Icon } from "../icons";
import { ThemeSwitch } from "../theme";
import { AdminNav, navItem } from "./nav";

const PROVIDER: Record<string, string> = { github: "GitHub", google: "Google" };

/** UX gate only. Every page and action calls requireAdmin() itself. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const who = await requireAdmin().catch(() => null);
  if (!who) redirect("/admin/login");
  // a missing or failing database only hides the badge
  const unread = (await getDb()?.then(countUnread).catch(() => 0)) ?? 0;
  return (
    <div className="grid min-h-svh grid-cols-[minmax(0,1fr)] md:grid-cols-[15rem_minmax(0,1fr)]">
      {/* fixed on desktop: the sidebar stays put while the page scrolls */}
      <nav aria-label="Manager" className="flex min-w-0 flex-col gap-1 border-b border-separator p-4 md:sticky md:top-0 md:h-svh md:overflow-y-auto md:border-b-0 md:border-r md:px-4 md:py-5">
        <Link href="/admin" className="mb-2 flex items-center gap-2.5 rounded-lg px-2 py-1 md:mb-4">
          <Image src={mark} alt="" width={32} height={32} className="size-8" priority />
          <span className="leading-tight">
            <span className="block text-sm font-medium">Om Dhakulkar</span>
            <span className="block text-xs text-muted">Portfolio manager</span>
          </span>
        </Link>
        <ul className="flex gap-1 overflow-x-auto [scrollbar-width:none] md:flex-1 md:flex-col">
          <AdminNav unread={unread} />
          <li className="md:mt-auto">
            <Link href="/en" prefetch={false} className={navItem}>
              <Icon name="external" />
              View site
            </Link>
          </li>
          <li>
            <ThemeSwitch />
          </li>
        </ul>
        <p className="hidden items-center gap-2 px-3 pt-3 font-mono text-[11px] text-muted md:flex">
          <span aria-hidden className="size-1.5 rounded-full bg-kin" />
          Signed in · {PROVIDER[who.provider] ?? who.provider}
        </p>
      </nav>
      <main className="min-w-0 px-4 pb-12 md:px-12">{children}</main>
    </div>
  );
}
