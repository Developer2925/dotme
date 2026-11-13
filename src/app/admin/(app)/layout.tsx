import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/auth";
import { isAdmin } from "@/lib/admin/require-admin";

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
      <nav aria-label="Manager" className="border-b border-separator p-4 md:border-b-0 md:border-r">
        <p className="mb-4 hidden px-3 text-xs uppercase tracking-widest text-muted md:block">Portfolio</p>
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
