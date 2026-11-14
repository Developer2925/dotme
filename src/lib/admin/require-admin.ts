import { auth } from "@/auth";
import { isAllowed, type AdminIdentity } from "./allow";
import { isProviderDisabled } from "./providers";

export class AdminError extends Error {}

/** The security boundary: call at the top of every admin page, server action and route handler. */
export async function requireAdmin(): Promise<AdminIdentity> {
  const session = await auth().catch(() => null); // missing AUTH_SECRET etc. fails closed
  if (!session?.admin || !isAllowed(session.admin)) throw new AdminError("forbidden");
  // a provider disconnected in settings loses its live sessions too (a store error fails closed)
  if (await isProviderDisabled(session.admin.provider)) throw new AdminError("forbidden");
  return session.admin;
}

export async function isAdmin(): Promise<boolean> {
  return requireAdmin().then(
    () => true,
    () => false,
  );
}

/** For admin pages: layouts and pages render in parallel, so each page redirects on its own. */
export async function requireAdminPage(): Promise<AdminIdentity> {
  const { redirect } = await import("next/navigation");
  return requireAdmin().catch(() => redirect("/admin/login"));
}
