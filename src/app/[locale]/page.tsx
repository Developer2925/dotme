import { notFound } from "next/navigation";
import { Hero } from "@/components/hero/hero";
import { About } from "@/components/sections/about";
import { Education } from "@/components/sections/education";
import { Experience } from "@/components/sections/experience";
import { Pet } from "@/components/pet/pet";
import { Activity } from "@/components/sections/activity";
import { Projects } from "@/components/sections/projects";
import { Skills } from "@/components/sections/skills";
import { StackSection } from "@/components/stack-section";
import { education } from "@/content/education";
import { experience } from "@/content/experience";
import { projects } from "@/content/projects";
import { skillGroups } from "@/content/skills";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getContributions } from "@/lib/contributions";
import { plate } from "@/lib/plate";

const ACCENTS = ["#F26A4B", "#E8B07A", "#9DB89A", "#8FB3C9", "#C9A6D8", "#E6C86E"];

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const s = t.sections;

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
          image: plate(p.title, accent),
          alt: p.title,
          eyebrow: `${n} · ${p.year}`,
          badge: n,
          heading: p.summary[locale],
          meta: `${p.year} · ${t.projects[kind]}`,
          description: p.description[locale],
          tags: p.stack,
          accent,
          href: `/${locale}/projects/${p.slug}`,
        };
      }),
  );
  const roles = experience.map((r) => ({
    company: r.company[locale],
    title: r.title[locale],
    period: r.period[locale],
    place: r.place[locale],
    points: r.points.map((pt) => pt[locale]),
  }));
  const groups = skillGroups.map((g) => ({ title: g.title[locale], skills: g.skills }));
  const contributions = await getContributions("Developer2925");
  const steps = education.map((e) => ({ school: e.school[locale], degree: e.degree[locale], period: e.period, note: e.note[locale] }));

  return (
    <div className="relative">
      <StackSection id="home" first label={t.nav.home}>
        <Hero t={t.hero} />
      </StackSection>
      <StackSection id="about" label={s.about}>
        <About t={t.about} title={s.about} />
      </StackSection>
      <StackSection id="projects" label={s.projects}>
        <Projects items={projectItems} t={t.projects} title={s.projects} />
      </StackSection>
      <StackSection id="skills" label={s.skills}>
        <Skills groups={groups} title={s.skills} kicker={t.skills.kicker} t={t.skillsUi}>
          {contributions && <Activity data={contributions} locale={locale} t={t.activity} />}
        </Skills>
      </StackSection>
      <StackSection id="experience" label={s.experience}>
        <Experience roles={roles} title={s.experience} kicker={t.experienceKicker} />
      </StackSection>
      <StackSection id="education" label={s.education}>
        <Education steps={steps} title={s.education} kicker={t.educationKicker} />
      </StackSection>
      {/* phase 6 */}
      <StackSection id="contact" label={s.contact}>
        <div className="mx-auto min-h-svh max-w-7xl px-6 py-28 md:px-12">
          <h2 className="font-serif text-4xl tracking-tight md:text-6xl">{s.contact}</h2>
        </div>
      </StackSection>
      <Pet t={t.pet} nav={t.nav} />
    </div>
  );
}
