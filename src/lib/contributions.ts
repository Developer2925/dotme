export type Day = { date: string; level: number; count: number };
export type Contributions = { total: number; days: Day[] };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Parse GitHub's public contribution calendar HTML. Only dates and numbers leave this function. */
export function parseContributions(html: string): Contributions {
  const counts = new Map<string, number>();
  for (const m of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const n = /^\s*([\d,]+)\s+contribution/.exec(m[2]);
    counts.set(m[1], n ? Number(n[1].replace(/,/g, "")) : 0);
  }

  const days: Day[] = [];
  for (const m of html.matchAll(/<td\b[^>]*class="ContributionCalendar-day"[^>]*>/g)) {
    const tag = m[0];
    const date = /data-date="([^"]+)"/.exec(tag)?.[1] ?? "";
    const level = Number(/data-level="(\d)"/.exec(tag)?.[1] ?? NaN);
    const id = /\bid="([^"]+)"/.exec(tag)?.[1] ?? "";
    if (!DATE.test(date) || !(level >= 0 && level <= 4)) continue;
    days.push({ date, level, count: counts.get(id) ?? 0 });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));

  const text = html.replace(/\s+/g, " ");
  const total = Number(/([\d,]+) contributions? in the last year/.exec(text)?.[1].replace(/,/g, "") ?? 0);
  return { total, days };
}

export function summarize(days: Day[]) {
  let longest = 0;
  let run = 0;
  let best: { date: string; count: number } | null = null;
  for (const d of days) {
    run = d.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
    if (d.count > 0 && (!best || d.count > best.count)) best = { date: d.date, count: d.count };
  }
  // today may still be empty: start counting from yesterday in that case
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  let current = 0;
  for (; i >= 0 && days[i].count > 0; i--) current++;
  return { activeDays: days.filter((d) => d.count > 0).length, longestStreak: longest, currentStreak: current, best };
}

/** Server-side fetch, revalidated daily. Returns null when GitHub is unreachable so the section can hide. */
export async function getContributions(user: string): Promise<Contributions | null> {
  if (!/^[A-Za-z0-9-]{1,39}$/.test(user)) return null;
  try {
    const res = await fetch(`https://github.com/users/${user}/contributions`, {
      next: { revalidate: 86_400 },
      headers: { "User-Agent": "portfolio-site" },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return null;
    const data = parseContributions(await res.text());
    return data.days.length ? data : null;
  } catch {
    return null;
  }
}
