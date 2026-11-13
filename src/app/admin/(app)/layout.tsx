import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/auth";
import { isAdmin } from "@/lib/admin/require-admin";
import logo from "../../icon.png";

const NAV = [
  ["/admin", "Content"],
  ["/admin/repos", "Repositories"],
  ["/admin/inbox", "Inbox"],
  ["/admin/versions", "Versions"],
] as const;

async function logout() {
  "use server";
  await signOut({ redirectTo: "/admin/login" });
}

/** UX gate only. Every page and action calls requireAdmin() itself. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect("/admin/login");
  const item = "block rounded-lg px-3 py-2 text-sm transition-colors duration-150 hover:bg-surface";
  return (
    <div className="grid min-h-svh md:grid-cols-[14rem_1fr]">
      {/* fixed on desktop: the sidebar stays put while the page scrolls */}
      <nav aria-label="Manager" className="border-b border-separator p-4 md:sticky md:top-0 md:h-svh md:overflow-y-auto md:border-b-0 md:border-r">
        <Link href="/admin" className="mb-6 flex items-center gap-3 rounded-lg px-3 py-1">
          <Image src={logo} alt="" width={32} height={32} className="size-8 rounded-full" priority />
          <span className="leading-tight">
            <span className="block text-sm font-semibold">Om Dhakulkar</span>
            <span className="block text-xs text-muted">Portfolio manager</span>
          </span>
        </Link>
        <ul className="flex gap-1 overflow-x-auto md:flex-col">
          {NAV.map(([href, label]) => (
            <li key={href}>
              <Link href={href} className={item}>
                {label}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/en" prefetch={false} className={`${item} text-muted`}>
              View site
            </Link>
          </li>
          <li>
            <form action={logout}>
              <button type="submit" className={`${item} w-full text-left text-muted`}>
                Sign out
              </button>
            </form>
          </li>
        </ul>
      </nav>
      <main className="min-w-0 p-4 md:p-8">{children}</main>
    </div>
  );
}
