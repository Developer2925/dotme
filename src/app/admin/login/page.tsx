import { Button } from "../ui";
import { redirect } from "next/navigation";
import githubIcon from "thesvg/github";
import googleIcon from "thesvg/google";
import { signIn } from "@/auth";
import { adminConfigured } from "@/lib/admin/allow";
import { isAdmin } from "@/lib/admin/require-admin";
import { iconMask } from "@/lib/icon-mask";

export const dynamic = "force-dynamic";

// Google's mark keeps its own colours (brand rule); GitHub's is a mask so it follows the button text colour
const GOOGLE_SRC = `data:image/svg+xml,${encodeURIComponent(googleIcon.svg)}`;
const GITHUB_MASK = iconMask(githubIcon);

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
          <Button type="submit" variant="secondary" fullWidth className="gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URI, nothing to optimise */}
            <img src={GOOGLE_SRC} alt="" width={18} height={18} className="size-[18px] shrink-0" />
            Continue with Google
          </Button>
        </form>
        <form action={github}>
          <Button type="submit" variant="secondary" fullWidth className="gap-3">
            <span
              aria-hidden
              style={{ maskImage: GITHUB_MASK, WebkitMaskImage: GITHUB_MASK }}
              className="size-[18px] shrink-0 bg-current [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]"
            />
            Continue with GitHub
          </Button>
        </form>
      </div>
    </main>
  );
}
