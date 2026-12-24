import Image from "next/image";
import { redirect } from "next/navigation";
import mark from "@/app/icon.png";
import { HeroWater } from "@/components/hero/water";
import { adminConfigured } from "@/lib/admin/allow";
import { isAdmin } from "@/lib/admin/require-admin";
import { SignIn } from "./sign-in";

export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!adminConfigured()) return <main className="grid min-h-svh place-items-center p-6">The manager is not configured.</main>;
  if (await isAdmin()) redirect("/admin");
  const { error } = await searchParams;
  return (
    // the water canvas fills this element; a click anywhere but the card drops a ripple
    <main className="relative grid min-h-svh items-center overflow-hidden p-6 md:px-40">
      <HeroWater />
      {/* centres the sun: right of the card on desktop, behind it on phones */}
      <div aria-hidden data-water-anchor className="pointer-events-none absolute left-1/2 top-[12%] aspect-square w-[min(42rem,140vw)] -translate-x-1/2 md:left-[69%] md:top-[18%]" />
      <div data-no-water className="relative w-full max-w-sm space-y-5 rounded-2xl border border-separator bg-background/70 p-8 backdrop-blur-xl motion-safe:animate-[rise_320ms_cubic-bezier(0.22,1,0.36,1)_120ms_both]">
        <Image src={mark} alt="" width={48} height={48} className="size-12" priority />
        <div className="space-y-1">
          <h1 className="text-xl font-medium">Portfolio manager</h1>
          <p className="text-sm text-subtle">Owner sign-in only</p>
        </div>
        {error && (
          <p role="alert" className="text-sm text-danger">
            Access denied. Only the site owner can sign in.
          </p>
        )}
        <SignIn />
      </div>
      <p aria-hidden className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 font-mono text-[11px] text-muted md:left-[69%]">
        Touch the water
      </p>
    </main>
  );
}
