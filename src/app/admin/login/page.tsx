import { redirect } from "next/navigation";
import { adminConfigured } from "@/lib/admin/allow";
import { isAdmin } from "@/lib/admin/require-admin";
import { SignIn } from "./sign-in";

export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!adminConfigured()) return <main className="grid min-h-svh place-items-center p-6">The manager is not configured.</main>;
  if (await isAdmin()) redirect("/admin");
  const { error } = await searchParams;
  return (
    <main className="grid min-h-svh place-items-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <h1 className="text-lg font-semibold">Portfolio manager</h1>
        {error && (
          <p role="alert" className="text-sm text-danger">
            Access denied. Only the site owner can sign in.
          </p>
        )}
        <SignIn />
      </div>
    </main>
  );
}
