import { describe, expect, it, vi } from "vitest";

// These fixtures use real 2026 dates; holidays.test.ts covers the holiday rules.
vi.mock("./holidays", () => ({ HOLIDAYS: new Set<string>() }));

import { buildTrend, periodCompliance } from "./dashboard";
import { addWeeks, type KimaiStaff } from "./overview";
import { resolvePeriod, yearEarlier, type Period } from "./period";

const H = 3600;
const monday = "2026-03-30";
const person = (id: number, registeredOn: string | null = "2020-01-01"): KimaiStaff => ({
  id,
  email: `${id}@example.com`,
  name: `P${id}`,
  title: null,
  registeredOn,
  division: null,
  department: null,
});
/** { userId: { "YYYY-MM-DD": hours } } as per-day seconds. */
const hours = (entries: Record<number, Record<string, number>>) =>
  new Map(
    Object.entries(entries).map(([id, days]) => [
      Number(id),
      new Map(Object.entries(days).map(([d, h]) => [d, h * H])),
    ]),
  );
const week = resolvePeriod("week", monday);

describe("periodCompliance", () => {
  it("averages people, capping each at 100%", () => {
    const daily = hours({ 1: { [monday]: 90 }, 2: { [monday]: 22.5 } }); // 200% -> 100, 50%
    expect(periodCompliance([person(1), person(2)], daily, week)).toBe(75);
  });

  it("counts people with no hours as 0%", () => {
    expect(periodCompliance([person(1), person(2)], hours({ 1: { [monday]: 45 } }), week)).toBe(50);
  });

  it("sums the days of the period and scales the target to its working days", () => {
    const daily = hours({ 1: { "2026-03-30": 4.5, "2026-03-31": 4.5 } });
    expect(periodCompliance([person(1)], daily, week)).toBe(20); // 9 of 45 h
    expect(periodCompliance([person(1)], daily, resolvePeriod("day", "2026-03-30"))).toBe(50); // 4.5 of 9 h
    expect(periodCompliance([person(1)], hours({ 1: { "2026-03-02": 99 } }), resolvePeriod("month", "2026-03-01"))).toBe(50); // 99 of 22 x 9 h
  });

  it("leaves out people who had not registered yet, and is null when nobody counts", () => {
    const people = [person(1), person(2, "2026-06-01")];
    expect(periodCompliance(people, hours({ 1: { [monday]: 45 } }), week)).toBe(100);
    expect(periodCompliance([person(2, "2026-06-01")], hours({}), week)).toBeNull();
  });
});

describe("buildTrend", () => {
  const trendOf = (period: Period, daily: ReturnType<typeof hours>) =>
    buildTrend(
      period,
      (p) => periodCompliance([person(1)], daily, p),
      (p) => periodCompliance([person(1)], daily, yearEarlier(p)),
    );

  it("steps by week for a week, against the same week a year earlier", () => {
    const trend = trendOf(week, hours({ 1: { [monday]: 45, [addWeeks(monday, -52)]: 22.5 } }));
    expect(trend).toHaveLength(12);
    expect(trend[0].from).toBe(addWeeks(monday, -11));
    expect(trend[11]).toEqual({ from: monday, label: "W14", thisYear: 100, lastYear: 50 });
  });

  it("steps by month for a month, against the same month a year earlier", () => {
    const daily = hours({ 1: { "2026-03-02": 198, "2025-03-03": 94.5 } }); // 22 working days -> 198 h; March 2025 had 21 -> 189 h
    const trend = trendOf(resolvePeriod("month", "2026-03-15"), daily);
    expect(trend).toHaveLength(12);
    expect(trend.map((p) => p.from.slice(5))).toEqual(Array(12).fill("").map((_, i) => `${String((i + 3) % 12 + 1).padStart(2, "0")}-01`)); // Apr ... Mar, one a month
    expect(trend[0].from).toBe("2025-04-01");
    expect(trend[11]).toEqual({ from: "2026-03-01", label: "Mar", thisYear: 100, lastYear: 50 });
  });

  it("steps by working day for a day, against the same weekday a year earlier", () => {
    const daily = hours({ 1: { "2026-03-30": 9, "2025-03-31": 4.5 } });
    const trend = trendOf(resolvePeriod("day", "2026-03-30"), daily); // a Monday
    expect(trend).toHaveLength(12);
    expect(trend[11]).toEqual({ from: "2026-03-30", label: "30 Mar", thisYear: 100, lastYear: 50 });
    expect(trend[10].from).toBe("2026-03-27"); // the Friday before: weekends are skipped
  });
});
