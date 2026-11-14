import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { Details } from "@/components/details";
import type { ResolvedField } from "@/lib/content/resolve";
import { SectionHeading } from "../section-heading";
import { ContactForm } from "./contact-form";

export type SocialItem = { id: string; label: string; handle: string; href: string; mask: string | null };

type Props = { t: Dictionary["contact"]; title: string; locale: Locale; email: string; socials: SocialItem[]; details?: ResolvedField[] };

/**
 * Last section. No fade-in reveals here: visitors usually arrive by jumping straight to it, and content that starts
 * invisible and fades in on arrival reads as a flicker.
 */
export function Contact({ t, title, locale, email, socials, details }: Props) {
  return (
    <div className="mx-auto flex min-h-svh max-w-7xl flex-col px-6 py-28 md:px-12 md:py-36">
      <SectionHeading index="06" title={title} kicker={t.kicker} />
      <div className="mt-14 grid gap-14 md:grid-cols-[1fr_1.25fr]">
        <div>
          <p className="font-serif text-3xl leading-snug tracking-tight md:text-4xl">{t.lead}</p>
          <h3 className="mt-12 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">{t.elsewhere}</h3>
          <ContactLinks emailLabel={t.emailLabel} email={email} socials={socials} />
          <Details fields={details} className="mt-8" />
        </div>
        <ContactForm t={t} locale={locale} />
      </div>
      <SiteFooter t={t} email={email} socials={socials} />
    </div>
  );
}

const rowLink = "flex items-center gap-4 py-4 transition-colors duration-150 hover-fine:text-coral";
const footerLink = "transition-colors duration-150 hover-fine:text-foreground";

function ContactLinks({ emailLabel, email, socials }: { emailLabel: string; email: string; socials: SocialItem[] }) {
  return (
    <ul className="mt-4 divide-y border-y">
      <li>
        <a href={`mailto:${email}`} data-cursor="Write" className={rowLink}>
          <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3.5 7 8.5 6 8.5-6" />
          </svg>
          <span className="text-base">{emailLabel}</span>
          <span className="ml-auto font-mono text-xs text-muted-foreground">{email}</span>
        </a>
      </li>
      {socials.map((s) => (
        <li key={s.id}>
          <a href={s.href} target="_blank" rel="noopener noreferrer" data-cursor="Open" className={rowLink}>
            <span
              aria-hidden
              style={s.mask ? { maskImage: s.mask, WebkitMaskImage: s.mask } : undefined}
              className={`size-5 shrink-0 ${s.mask ? "bg-current [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]" : ""}`}
            />
            <span className="text-base">{s.label}</span>
            <span className="ml-auto font-mono text-xs text-muted-foreground">{s.handle}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function SiteFooter({ t, email, socials }: { t: Dictionary["contact"]; email: string; socials: SocialItem[] }) {
  return (
    <footer className="mt-auto pt-24">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t pt-6 font-mono text-[11px] text-muted-foreground">
        <p>{t.footer}</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          <li>
            <a href={`mailto:${email}`} className={footerLink}>
              {email}
            </a>
          </li>
          {socials.map((s) => (
            <li key={s.id}>
              <a href={s.href} target="_blank" rel="noopener noreferrer" className={footerLink}>
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        <a href="#home" className={footerLink}>
          {t.footerTop} ↑
        </a>
      </div>
    </footer>
  );
}
