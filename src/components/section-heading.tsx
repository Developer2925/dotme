type Props = { index: string; title: string; kicker?: string };

export function SectionHeading({ index, title, kicker }: Props) {
  return (
    <div className="flex items-end justify-between gap-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-coral">
          {index} {kicker && <span className="text-muted-foreground">· {kicker}</span>}
        </p>
        <h2 className="mt-3 font-serif text-4xl tracking-tight md:text-6xl">{title}</h2>
      </div>
    </div>
  );
}
