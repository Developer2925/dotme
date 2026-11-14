import githubIcon from "thesvg/github";
import googleIcon from "thesvg/google";
import { iconMask } from "@/lib/icon-mask";
import type { Provider } from "@/lib/admin/providers";

// same treatment as the login buttons: Google keeps its brand colours, GitHub follows the text colour
const GOOGLE_SRC = `data:image/svg+xml,${encodeURIComponent(googleIcon.svg)}`;
const GITHUB_MASK = iconMask(githubIcon);

export function ProviderIcon({ provider }: { provider: Provider }) {
  if (provider === "google")
    return <img src={GOOGLE_SRC} alt="" width={20} height={20} className="size-5 shrink-0" />;
  return (
    <span
      aria-hidden
      style={{ maskImage: GITHUB_MASK, WebkitMaskImage: GITHUB_MASK }}
      className="size-5 shrink-0 bg-current [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]"
    />
  );
}
