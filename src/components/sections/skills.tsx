import { Details } from "@/components/details";
import type { ResolvedField } from "@/lib/content/resolve";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { Reveal } from "../reveal";
import { SectionHeading } from "../section-heading";
import { IconGlyph } from "@/components/icon-glyph";
import type { Glyph } from "@/lib/content/icons";

export type SkillGroupItem = {
  title: string;
  details?: ResolvedField[];
  skills: { label: string; icon: Glyph | null; level: number; projects: number; details?: ResolvedField[] }[];
};

type Props = {
  groups: SkillGroupItem[];
  title: string;
  alt: string;
  tagline: string;
  t: Dictionary["skillsUi"];
  details?: ResolvedField[];
  children?: React.ReactNode;
};

/** 0 Learning … 3 Expert; the pips show tier + 1, and only Expert is drawn in shu. */
const tierIndex = (level: number) => (level >= 85 ? 3 : level >= 70 ? 2 : level >= 50 ? 1 : 0);
const PIPS = [0, 1, 2, 3];

export function Skills({ groups, title, alt, tagline, t, details, children }: Props) {
  const tiers = t.tiers.split("|");
  return (
    <div className="px-5 py-24 md:px-10 lg:px-[5.5%] lg:py-32">
      <SectionHeading title={title} alt={alt} tagline={tagline} />
      <div className="mt-16 grid gap-x-12 gap-y-12 md:grid-cols-2 xl:grid-cols-4">
        {groups.map((g) => (
          <Reveal key={g.title}>
            <h3 className="text-sm font-medium text-[var(--hero-3)]">{g.title}</h3>
            <ul className="mt-4 border-t">
              {g.skills.map((s) => {
                const tier = tierIndex(s.level);
                const meta = s.projects > 0 ? `${tiers[tier]} · ${s.projects}${s.projects === 1 ? t.usedOne : t.used}` : tiers[tier];
                return (
                  <li key={s.label} className="border-b py-3.5">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex min-w-0 items-center gap-3">
                        {s.icon && <IconGlyph icon={s.icon} className="size-4 shrink-0 text-muted-foreground" />}
                        <div className="min-w-0">
                          <p className="text-base font-medium text-foreground">{s.label}</p>
                          <p className="mt-0.5 text-[13px] text-[var(--hero-3)]">{meta}</p>
                        </div>
                      </div>
                      <span
                        role="meter"
                        aria-label={s.label}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={s.level}
                        aria-valuetext={tiers[tier]}
                        className="flex shrink-0 gap-[3px]"
                      >
                        {PIPS.map((p) => (
                          <span
                            key={p}
                            className={`h-3.5 w-1 rounded-[1px] ${p > tier ? "bg-border" : tier === 3 ? "bg-chart-1" : "bg-foreground"}`}
                          />
                        ))}
                      </span>
                    </div>
                    <Details fields={s.details} className="mt-2" />
                  </li>
                );
              })}
            </ul>
            <Details fields={g.details} className="mt-4" />
          </Reveal>
        ))}
      </div>
      <Details fields={details} className="mt-10" />
      {children}
    </div>
  );
}
