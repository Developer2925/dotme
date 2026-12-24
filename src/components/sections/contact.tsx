import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { Details } from "@/components/details";
import type { ResolvedField } from "@/lib/content/resolve";
import type { Glyph } from "@/lib/content/icons";
import { ContactForm } from "./contact-form";

export type SocialItem = { id: string; label: string; handle: string; href: string; icon: Glyph | null };

type Props = { t: Dictionary["contact"]; locale: Locale; email: string; socials: SocialItem[]; details?: ResolvedField[] };

const link = "transition-colors duration-200 hover-fine:text-chart-1";

/**
 * Last section, with the site footer. No fade-in reveals here: visitors usually arrive by jumping straight to it,
 * and content that starts invisible and fades in on arrival reads as a flicker.
 */
export function Contact({ t, locale, email, socials, details }: Props) {
  return (
    <div className="flex min-h-svh flex-col px-5 pb-16 pt-24 md:px-10 lg:px-[5.5%] lg:pt-40">
      <div className="mb-24 grid gap-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:gap-24">
        <div className="flex min-w-0 flex-col gap-8">
          <div className="flex items-center gap-4 md:gap-6">
            <h2 className="font-display text-[64px] font-semibold leading-[0.95] tracking-[-0.04em] text-foreground md:text-[96px] xl:text-[120px] [font-variation-settings:'opsz'_14]">
              {t.kicker}
            </h2>
            {/* the hanko seal: the brand mark, decorative */}
            <span
              aria-hidden
              className="grid size-14 shrink-0 place-items-center rounded-[10px] bg-chart-1 font-mincho text-base font-semibold text-[#0e0e0c] md:size-[72px] md:rounded-[12px] md:text-xl"
            >
              どうぞ
            </span>
          </div>
          <p className="max-w-[520px] text-lg leading-[1.5] text-muted-foreground md:text-xl">{t.lead}</p>
          <a
            href={`mailto:${email}`}
            data-cursor="Write"
            className={`w-fit text-xl font-medium tracking-[-0.01em] text-foreground [overflow-wrap:anywhere] md:text-[28px] ${link}`}
          >
            {email}
          </a>
          {socials.length > 0 && (
            <div>
              <h3 className="sr-only">{t.elsewhere}</h3>
              <ul className="flex flex-wrap gap-x-8 gap-y-4">
                {socials.map((s) => (
                  <li key={s.id}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer" data-cursor="Open" className="group flex flex-col gap-1">
                      <span className="text-[13px] text-[var(--hero-3)]">{s.label}</span>
                      <span className="text-[15px] font-medium text-foreground transition-colors duration-200 group-hover:text-chart-1">
                        {s.handle}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Details fields={details} />
        </div>
        <ContactForm t={t} locale={locale} />
      </div>

      <footer className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t pt-6 text-[13px]">
        <p className="text-[var(--hero-3)]">{t.footer}</p>
        <a href="#home" className={`text-muted-foreground ${link}`}>
          {t.footerTop} ↑
        </a>
      </footer>
    </div>
  );
}
