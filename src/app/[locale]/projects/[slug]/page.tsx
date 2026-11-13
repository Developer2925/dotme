import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Details } from "@/components/details";
import { Gallery } from "@/components/gallery";
import { TransitionLink } from "@/components/transition/transition-provider";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getContent, getPublishedContent } from "@/lib/content/get-content";
import { pick, resolveFields } from "@/lib/content/resolve";

type Props = { params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = true; // projects added in the manager render on first request

export async function generateStaticParams() {
  const projects = (await getPublishedContent()).projects.items;
  return locales.flatMap((locale) => projects.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const projects = (await getContent()).projects.items;
  const project = projects.find((p) => p.slug === slug);
  if (!isLocale(locale) || !project) return {};
  return { title: `${project.title} — Om Dhakulkar`, description: pick(project.summary, locale) };
}

export default async function CaseStudy({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const projects = (await getContent()).projects.items;
  const index = projects.findIndex((p) => p.slug === slug);
  if (index < 0) notFound();
  const project = projects[index];
  const next = projects[(index + 1) % projects.length];
  const t = getDictionary(locale);
  const c = t.caseStudy;

  const facts = [
    [c.type, t.projects[project.kind]],
    [c.year, project.year],
  ];

  return (
    <article className="mx-auto min-h-svh max-w-4xl px-6 pb-28 pt-32 md:px-12">
      <TransitionLink
        href={`/${locale}#projects`}
        className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground transition-colors hover-fine:text-foreground"
      >
        ← {c.back}
      </TransitionLink>

      <p className="mt-12 font-mono text-xs uppercase tracking-[0.2em] text-coral">
        {String(index + 1).padStart(2, "0")} · {project.year}
      </p>
      <h1 className="mt-4 font-serif text-5xl leading-[1.05] tracking-tight md:text-7xl">{project.title}</h1>
      <p className="mt-6 max-w-2xl text-xl text-muted-foreground">{pick(project.summary, locale)}</p>
      {project.cover && (
        // eslint-disable-next-line @next/next/no-img-element -- already resized WebP from /media
        <img
          src={`/media/${project.cover.id}`}
          alt={pick(project.cover.alt, locale) || project.title}
          width={project.cover.w}
          height={project.cover.h}
          fetchPriority="high"
          // phone screens stay whole and centred; wide screens fill the column
          className={
            project.cover.h > project.cover.w
              ? "mx-auto mt-10 max-h-[80svh] w-auto rounded-[2rem] border"
              : "mt-10 h-auto w-full rounded-2xl border" // natural shape: width/height attrs already reserve the space
          }
        />
      )}

      <dl className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border">
        {facts.map(([k, v]) => (
          <div key={k} className="bg-card p-5">
            <dt className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{k}</dt>
            <dd className="mt-1 text-lg">{v}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-14">
        <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">{c.overview}</h2>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed">{pick(project.description, locale)}</p>
      </section>

      <section className="mt-12">
        <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">{c.stack}</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {project.stack.map((s) => (
            <li key={s} className="rounded-full border bg-card px-3 py-1.5 font-mono text-xs">
              {s}
            </li>
          ))}
        </ul>
      </section>

      {project.gallery.length > 0 && (
        <section className="mt-12">
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">{c.gallery}</h2>
          <Gallery
            closeLabel={c.close}
            images={project.gallery.map((g) => ({
              src: `/media/${g.id}`,
              thumb: `/media/${g.id}?s=thumb`,
              alt: pick(g.alt, locale) || project.title,
              w: g.w,
              h: g.h,
            }))}
          />
        </section>
      )}

      <Details fields={resolveFields(project.custom, locale)} className="mt-12" />

      {!project.cover && project.gallery.length === 0 && (
        <p className="mt-12 rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">{c.notes}</p>
      )}

      <TransitionLink
        href={`/${locale}/projects/${next.slug}`}
        className="mt-16 block border-t pt-8 transition-colors hover-fine:text-coral"
      >
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">{c.next} →</span>
        <span className="mt-2 block font-serif text-3xl tracking-tight md:text-5xl">{next.title}</span>
      </TransitionLink>
    </article>
  );
}
