import { notFound } from "next/navigation";
import { Hero } from "@/components/hero/hero";
import { StackSection } from "@/components/stack-section";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

const sectionIds = ["about", "projects", "skills", "experience", "contact"] as const;

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);

  return (
    <div className="relative">
      <StackSection id="home" first label={t.nav.home}>
        <Hero t={t.hero} />
      </StackSection>
      {/* shells; filled in phases 3–6 */}
      {sectionIds.map((id) => (
        <StackSection key={id} id={id} label={t.sections[id]}>
          <div className="mx-auto min-h-svh max-w-7xl px-6 py-24 md:px-12">
            <h2 className="font-serif text-4xl tracking-tight md:text-5xl">{t.sections[id]}</h2>
          </div>
        </StackSection>
      ))}
    </div>
  );
}
