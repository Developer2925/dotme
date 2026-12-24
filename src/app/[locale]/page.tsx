import { notFound } from "next/navigation";
import { Hero } from "@/components/hero/hero";
import { About } from "@/components/sections/about";
import { Education } from "@/components/sections/education";
import { Experience } from "@/components/sections/experience";
import { ChapterScrubber } from "@/components/chapter-scrubber";
import { Pet } from "@/components/pet/pet";
import { Activity } from "@/components/sections/activity";
import { Contact } from "@/components/sections/contact";
import { Projects } from "@/components/sections/projects";
import { Skills } from "@/components/sections/skills";
import { TrackedRepos } from "@/components/sections/tracked-repos";
import { StackSection } from "@/components/stack-section";
import { SECTIONS } from "@/components/section-ids";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getContent } from "@/lib/content/get-content";
import { pick, resolveChips, resolveFields, resolveRoles, resolveSkills, resolveSocials, resolveSteps } from "@/lib/content/resolve";
import { getContributions } from "@/lib/contributions";
import { preview } from "@/lib/preview";
import { getTrackedRepos } from "@/lib/repos/get-tracked";

const ACCENTS = ["#F26A4B", "#E8B07A", "#9DB89A", "#8FB3C9", "#C9A6D8", "#E6C86E"];

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const s = t.sections;
  const c = await getContent();
  const hero = { ...t.hero, greeting: pick(c.hero.greeting, locale), role: pick(c.hero.role, locale) };
  const about = {
    ...t.about,
    lead: pick(c.about.lead, locale),
    body: pick(c.about.body, locale),
    based: pick(c.about.based, locale),
    languages: pick(c.about.languages, locale),
    degree: pick(c.about.degree, locale),
    focus: pick(c.about.focus, locale),
  };
  const projects = c.projects.items;

  // resolve localized content on the server; client components get plain strings
  const projectItems = (["professional", "personal"] as const).flatMap((kind) =>
    projects
      .filter((p) => p.kind === kind)
      .map((p, i) => {
        const accent = ACCENTS[i % ACCENTS.length];
        const n = String(i + 1).padStart(2, "0");
        return {
          kind,
          title: p.lines[0],
          subtitle: p.lines[1],
          label: p.title,
          // uploaded cover, else the empty preview card (decorative: the title is the heading next to it)
          image: p.cover ? `/media/${p.cover.id}` : preview(accent),
          thumb: p.cover ? `/media/${p.cover.id}?s=thumb` : undefined,
          photo: p.cover ? (p.cover.h > p.cover.w ? ("tall" as const) : ("wide" as const)) : undefined,
          alt: p.cover ? pick(p.cover.alt, locale) || p.title : "",
          eyebrow: `${n} · ${p.year}`,
          badge: n,
          heading: pick(p.summary, locale),
          meta: `${p.year} · ${t.projects[kind]}`,
          description: pick(p.description, locale),
          tags: p.stack,
          accent,
          href: `/${locale}/projects/${p.slug}`,
        };
      }),
  );
  const roles = resolveRoles(c, locale);
  const groups = resolveSkills(c, locale);
  const [contributions, repos] = await Promise.all([getContributions("Developer2925"), getTrackedRepos()]);
  const steps = resolveSteps(c, locale);
  const details = (section: keyof typeof c) => resolveFields(c[section].custom, locale);

  return (
    <div className="relative">
      <StackSection id="home" first label={t.nav.home}>
        <Hero
          t={hero}
          chips={resolveChips(c)}
          meta={c.hero.meta.map((m) => pick(m, locale)).filter(Boolean)}
          now={c.hero.now.slug ? { text: pick(c.hero.now.text, locale), href: `/${locale}/projects/${c.hero.now.slug}` } : null}
          session={c.hero.session}
          sections={SECTIONS.length}
          details={details("hero")}
        />
      </StackSection>
      <StackSection id="about" label={s.about}>
        <About t={about} title={s.about} details={details("about")} />
      </StackSection>
      <StackSection id="projects" label={s.projects}>
        <Projects items={projectItems} t={t.projects} title={s.projects} details={details("projects")} />
      </StackSection>
      <StackSection id="skills" label={s.skills}>
        <Skills groups={groups} title={s.skills} kicker={t.skills.kicker} t={t.skillsUi} details={details("skills")}>
          {contributions && <Activity data={contributions} locale={locale} t={t.activity} />}
          <TrackedRepos repos={repos} locale={locale} t={t.activity} />
        </Skills>
      </StackSection>
      <StackSection id="experience" label={s.experience}>
        <Experience roles={roles} title={s.experience} kicker={t.experienceKicker} details={details("experience")} />
      </StackSection>
      <StackSection id="education" label={s.education}>
        <Education steps={steps} title={s.education} kicker={t.educationKicker} details={details("education")} />
      </StackSection>
      <StackSection id="contact" last label={s.contact}>
        <Contact t={t.contact} title={s.contact} locale={locale} email={c.contact.email} socials={resolveSocials(c)} details={details("contact")} />
      </StackSection>
      <ChapterScrubber labels={t.nav} t={t.chapters} />
      <Pet t={t.pet} nav={t.nav} />
    </div>
  );
}
