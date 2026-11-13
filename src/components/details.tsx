import type { ResolvedField } from "@/lib/content/resolve";

/** Owner-added custom fields. Text only (React escapes it); links are https/mailto by schema. */
export function Details({ fields, className = "" }: { fields?: ResolvedField[]; className?: string }) {
  if (!fields?.length) return null;
  return (
    <dl className={`grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[max-content_1fr] ${className}`}>
      {fields.map((f) => (
        <div key={f.id} className="contents">
          <dt className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">{f.label}</dt>
          <dd className="leading-relaxed">
            {f.kind === "text" && f.text}
            {f.kind === "link" && (
              <a
                href={f.href}
                {...(f.href.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="underline decoration-coral underline-offset-4 transition-colors duration-150 hover-fine:text-coral"
              >
                {f.text}
              </a>
            )}
            {f.kind === "list" && (
              <ul className="flex flex-wrap gap-2">
                {f.items.map((it, i) => (
                  <li key={i} className="rounded-full border border-foreground/15 px-3 py-1 text-xs">
                    {it}
                  </li>
                ))}
              </ul>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
