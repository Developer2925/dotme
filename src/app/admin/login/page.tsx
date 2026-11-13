import { Button } from "@heroui/react";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { adminConfigured } from "@/lib/admin/allow";
import { isAdmin } from "@/lib/admin/require-admin";

export const dynamic = "force-dynamic";

async function google() {
  "use server";
  await signIn("google", { redirectTo: "/admin" });
}

async function github() {
  "use server";
  await signIn("github", { redirectTo: "/admin" });
}

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!adminConfigured()) return <main className="grid min-h-svh place-items-center p-6">The manager is not configured.</main>;
  if (await isAdmin()) redirect("/admin");
  const { error } = await searchParams;
  return (
    <main className="grid min-h-svh place-items-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <h1 className="text-2xl font-semibold">Portfolio manager</h1>
        {error && (
          <p role="alert" className="text-sm text-danger">
            Access denied. Only the site owner can sign in.
          </p>
        )}
        <form action={google}>
          <Button type="submit" fullWidth>
            Continue with Google
          </Button>
        </form>
        <form action={github}>
          <Button type="submit" variant="secondary" fullWidth>
            Continue with GitHub
          </Button>
        </form>
      </div>
    </main>
  );
}
