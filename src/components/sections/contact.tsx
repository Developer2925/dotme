import { EMAIL, SOCIALS } from "@/content/links";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { iconMask } from "@/lib/icon-mask";
import github from "thesvg/github";
import instagram from "thesvg/instagram";
import linkedin from "thesvg/linkedin";
import { Reveal } from "../reveal";
import { SectionHeading } from "../section-heading";
import { ContactForm } from "./contact-form";

const ICONS = { github, linkedin, instagram };

export function Contact({ t, title, locale }: { t: Dictionary["contact"]; title: string; locale: Locale }) {
  return (
    <div className="mx-auto flex min-h-svh max-w-7xl flex-col px-6 py-28 md:px-12 md:py-36">
      <SectionHeading index="06" title={title} kicker={t.kicker} />
      <div className="mt-14 grid gap-14 md:grid-cols-[1fr_1.25fr]">
        <div>
          <Reveal>
            <p className="font-serif text-3xl leading-snug tracking-tight md:text-4xl">{t.lead}</p>
          </Reveal>
          <Reveal delay={0.1}>
            <h3 className="mt-12 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">{t.elsewhere}</h3>
            <ul className="mt-4 divide-y border-y">
              <li>
                <a
                  href={`mailto:${EMAIL}`}
                  data-cursor="Write"
                  className="flex items-center gap-4 py-4 transition-colors duration-150 hover-fine:text-coral"
                >
                  <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3.5 7 8.5 6 8.5-6" />
                  </svg>
                  <span className="text-base">{t.emailLabel}</span>
                  <span className="ml-auto font-mono text-xs text-muted-foreground">{EMAIL}</span>
                </a>
              </li>
              {SOCIALS.map((s) => {
                const mask = iconMask(ICONS[s.id]);
                return (
                  <li key={s.id}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="Open"
                      className="flex items-center gap-4 py-4 transition-colors duration-150 hover-fine:text-coral"
                    >
                      <span
                        aria-hidden
                        style={{ maskImage: mask, WebkitMaskImage: mask }}
                        className="size-5 shrink-0 bg-current [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]"
                      />
                      <span className="text-base">{s.label}</span>
                      <span className="ml-auto font-mono text-xs text-muted-foreground">{s.handle}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </Reveal>
        </div>
        <Reveal delay={0.05}>
          <ContactForm t={t} locale={locale} />
        </Reveal>
      </div>
      <footer className="mt-auto pt-24">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t pt-6 font-mono text-[11px] text-muted-foreground">
          <p>{t.footer}</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            <li>
              <a href={`mailto:${EMAIL}`} className="transition-colors duration-150 hover-fine:text-foreground">
                {EMAIL}
              </a>
            </li>
            {SOCIALS.map((s) => (
              <li key={s.id}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors duration-150 hover-fine:text-foreground"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
          <a href="#home" className="transition-colors duration-150 hover-fine:text-foreground">
            {t.footerTop} ↑
          </a>
        </div>
      </footer>
    </div>
  );
}
