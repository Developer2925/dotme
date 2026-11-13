import { describe, expect, it } from "vitest";
import { parseContributions, summarize } from "./contributions";

const html = `
<h2 tabindex="-1" id="js-contribution-activity-description" class="f4 text-normal mb-2">
      1,234
      contributions
        in the last year
</h2>
<td tabindex="0" data-ix="0" style="width: 11px" data-date="2025-11-10" id="contribution-day-component-1-0" data-level="0" role="gridcell" class="ContributionCalendar-day"></td>
<td tabindex="0" data-ix="0" style="width: 11px" data-date="2025-11-09" id="contribution-day-component-0-0" data-level="2" role="gridcell" class="ContributionCalendar-day"></td>
<td tabindex="0" data-ix="0" style="width: 11px" data-date="2025-11-11" id="contribution-day-component-2-0" data-level="4" role="gridcell" class="ContributionCalendar-day"></td>
<tool-tip id="t1" for="contribution-day-component-0-0" class="sr-only">3 contributions on November 9th.</tool-tip>
<tool-tip id="t2" for="contribution-day-component-1-0" class="sr-only">No contributions on November 10th.</tool-tip>
<tool-tip id="t3" for="contribution-day-component-2-0" class="sr-only">1 contribution on November 11th.</tool-tip>
<td data-date="<script>" id="x" data-level="9" class="ContributionCalendar-day"></td>
`;

describe("parseContributions", () => {
  const data = parseContributions(html);
  it("reads the yearly total with thousands separators", () => expect(data.total).toBe(1234));
  it("returns days sorted by date with counts from tooltips", () =>
    expect(data.days).toEqual([
      { date: "2025-11-09", level: 2, count: 3 },
      { date: "2025-11-10", level: 0, count: 0 },
      { date: "2025-11-11", level: 4, count: 1 },
    ]));
  it("drops cells with invalid dates or levels", () => expect(data.days.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.date))).toBe(true));
  it("empty html gives empty data", () => expect(parseContributions("")).toEqual({ total: 0, days: [] }));
});

describe("summarize", () => {
  const day = (date: string, count: number) => ({ date, count, level: count ? 1 : 0 });
  const days = [day("2026-01-01", 2), day("2026-01-02", 5), day("2026-01-03", 0), day("2026-01-04", 1), day("2026-01-05", 1), day("2026-01-06", 1)];
  const s = summarize(days);
  it("active days", () => expect(s.activeDays).toBe(5));
  it("longest streak", () => expect(s.longestStreak).toBe(3));
  it("current streak counts back from the last day", () => expect(s.currentStreak).toBe(3));
  it("best day", () => expect(s.best).toEqual({ date: "2026-01-02", count: 5 }));
  it("an empty today does not break the streak yet", () =>
    expect(summarize([day("2026-01-01", 1), day("2026-01-02", 0)]).currentStreak).toBe(1));
  it("two empty days end the streak", () =>
    expect(summarize([day("2026-01-01", 1), day("2026-01-02", 0), day("2026-01-03", 0)]).currentStreak).toBe(0));
  it("handles no days", () => expect(summarize([])).toEqual({ activeDays: 0, longestStreak: 0, currentStreak: 0, best: null }));
});
