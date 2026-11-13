import type { Dictionary } from "@/i18n/dictionaries/en";
import type { PublicRepo } from "@/lib/repos/get-tracked";

export function TrackedRepos({ repos, locale, t }: { repos: PublicRepo[]; locale: string; t: Dictionary["activity"] }) {
  if (!repos.length) return null;
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "Asia/Tokyo" });
  return (
    <section aria-labelledby="repos-title" className="mt-10">
      <h3 id="repos-title" className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
        {t.repos}
      </h3>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {repos.map((r) => (
          <li key={r.id} className="rounded-2xl border p-4">
            <p className="font-mono text-sm">{r.name ?? t.privateRepo}</p>
            <p className="mt-3 font-serif text-2xl">
              {r.commitsYear ?? "—"} <span className="font-sans text-sm text-muted-foreground">{r.commitsYear === null ? t.warming : t.commitsYear}</span>
            </p>
            {r.pushedAt && (
              <p className="mt-2 text-xs text-muted-foreground">
                {t.lastPush}: {date.format(new Date(r.pushedAt))}
              </p>
            )}
            {r.languages.length > 0 && <p className="mt-2 text-xs text-muted-foreground">{r.languages.join(" · ")}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
