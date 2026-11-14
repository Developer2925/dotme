"use client";

import { useState } from "react";
import githubIcon from "thesvg/github";
import googleIcon from "thesvg/google";
import { iconMask } from "@/lib/icon-mask";
import { Button } from "../ui";
import { signInWith } from "./actions";

// Google's mark keeps its own colours (brand rule); GitHub's is a mask so it follows the button text colour
const GOOGLE_SRC = `data:image/svg+xml,${encodeURIComponent(googleIcon.svg)}`;
const GITHUB_MASK = iconMask(githubIcon);

/**
 * The provider buttons only exist after a deliberate "Sign in" click, and are built in the browser. Google's Safe
 * Browsing flagged the site as "Deceptive pages": a new free-hosting address whose page shows "Continue with Google /
 * GitHub" with brand logos is the shape of a phishing page. The served HTML now has neither the names nor the logos.
 */
export function SignIn() {
  const [shown, setShown] = useState(false);
  if (!shown)
    return (
      <Button variant="secondary" fullWidth onPress={() => setShown(true)}>
        Sign in
      </Button>
    );
  return (
    <div className="space-y-3">
      <form action={signInWith.bind(null, "google")}>
        <Button type="submit" variant="secondary" fullWidth className="gap-3" autoFocus>
          {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URI, nothing to optimise */}
          <img src={GOOGLE_SRC} alt="" width={18} height={18} className="size-[18px] shrink-0" />
          Continue with Google
        </Button>
      </form>
      <form action={signInWith.bind(null, "github")}>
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
  );
}
