import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Bricolage_Grotesque, Geist, Geist_Mono, Inter, JetBrains_Mono, Playfair_Display, Shippori_Mincho } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { Navbar } from "@/components/navbar/navbar";
import { Cursor } from "@/components/cursor";
import { HeroWater } from "@/components/hero/water";
import { SmoothScroll } from "@/components/smooth-scroll";
import { Welcome } from "@/components/welcome";
import { TransitionProvider } from "@/components/transition/transition-provider";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getContent } from "@/lib/content/get-content";
import { pick } from "@/lib/content/resolve";
import { devLanOrigin } from "@/lib/lan-address";
import { siteUrl } from "@/lib/site-url";
import "../globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap" });
// small labels only: not worth a place in the critical path
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap", preload: false });
// hero faces (Figma: Bricolage Grotesque headline, Geist lead, Geist Mono rails); mono is small text, not preloaded
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--nf-bricolage", display: "swap", axes: ["opsz"] });
const geist = Geist({ subsets: ["latin"], variable: "--nf-geist", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--nf-geist-mono", display: "swap", preload: false });
// section-title kanji (Figma: Shippori Mincho SemiBold); a few glyphs per page, so not preloaded
const mincho = Shippori_Mincho({ subsets: ["latin"], weight: "600", variable: "--nf-mincho", display: "swap", preload: false });

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

// dark is the default theme; ThemeColor (client) switches it to the light background when that theme is on
export const viewport: Viewport = { themeColor: "#0e0e0c" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return {
    metadataBase: new URL(siteUrl()),
    title: t.meta.title,
    description: t.meta.description,
    alternates: { canonical: `/${locale}`, languages: { en: "/en", ja: "/ja", "x-default": "/en" } },
    openGraph: {
      type: "website",
      siteName: "Om Dhakulkar",
      title: t.meta.title,
      description: t.meta.description,
      locale: locale === "ja" ? "ja_JP" : "en_US",
      url: `/${locale}`,
    },
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const welcome = pick((await getContent()).hero.welcome, locale);

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${inter.variable} ${playfair.variable} ${jetbrains.variable} ${bricolage.variable} ${geist.variable} ${geistMono.variable} ${mincho.variable}`}
    >
      {/* extensions (e.g. ColorZilla) add attributes to <body> before React hydrates */}
      <body suppressHydrationWarning>
        <ThemeProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-card focus:px-4 focus:py-2"
          >
            {t.skip}
          </a>
          <Welcome text={welcome} sub={t.loader.sub} loadingLabel={t.loader.loading} />
          <TransitionProvider>
            <Navbar locale={locale} t={t.nav} toggles={t.toggles} devOrigin={devLanOrigin()} />
            <main id="main">{children}</main>
          </TransitionProvider>
          <SmoothScroll />
          <Cursor />
          <HeroWater page />
        </ThemeProvider>
      </body>
    </html>
  );
}
