import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

const sectionIds = ["about", "projects", "skills", "experience", "contact"] as const;

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);

  return (
    <>
      <section id="home" className="flex min-h-svh flex-col justify-center px-6 md:px-16">
        <h1 className="font-serif text-5xl tracking-tight md:text-7xl">{t.hero.greeting}</h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">{t.hero.role}</p>
      </section>
      {/* shells; filled in phases 3–6 */}
      {sectionIds.map((id) => (
        <section key={id} id={id} className="min-h-[80svh] border-t px-6 py-24 md:px-16">
          <h2 className="font-serif text-4xl tracking-tight">{t.sections[id]}</h2>
        </section>
      ))}
    </>
  );
}
