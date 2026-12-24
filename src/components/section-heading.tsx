type Props = {
  title: string;
  /** Small label beside the title in the other language (kanji on /en, English on /ja). */
  alt?: string;
  /** One line on the right, under the title on phones. */
  tagline?: string;
};

const latin = (s: string) => !/[^\u0000-\u024f]/.test(s);

/** Figma section head: display title + alt label, tagline at the far right, baselines aligned. */
export function SectionHeading({ title, alt, tagline }: Props) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-10">
      <div className="flex items-baseline gap-4 md:gap-5">
        <h2 className="font-display text-[40px] leading-none font-semibold tracking-[-0.02em] text-foreground [font-variation-settings:'opsz'_14] md:text-[56px]">
          {title}
        </h2>
        {alt && (
          <span aria-hidden className={`text-[var(--hero-3)] ${latin(alt) ? "font-geist-mono text-sm" : "font-mincho text-lg font-semibold md:text-xl"}`}>
            {alt}
          </span>
        )}
      </div>
      {tagline && <p className="font-geist text-base leading-normal text-muted-foreground md:w-[360px] md:shrink-0">{tagline}</p>}
    </div>
  );
}
