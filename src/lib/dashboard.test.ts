import { describe, expect, it } from "vitest";
import { buildTrend, TREND_WEEKS, weekCompliance } from "./dashboard";
import { addWeeks, type KimaiStaff } from "./overview";

const H = 3600;
const week = "2026-03-30";
const person = (id: number, registeredOn: string | null = "2020-01-01"): KimaiStaff => ({
  id,
  email: `${id}@example.com`,
  name: `P${id}`,
  title: null,
  registeredOn,
  teamIds: [],
});
const hours = (entries: Record<number, Record<string, number>>) =>
  new Map(
    Object.entries(entries).map(([id, weeks]) => [
      Number(id),
      new Map(Object.entries(weeks).map(([w, h]) => [w, h * H])),
    ]),
  );

describe("weekCompliance", () => {
  it("averages people, capping each at 100%", () => {
    const weekly = hours({ 1: { [week]: 90 }, 2: { [week]: 22.5 } }); // 200% -> 100, 50%
    expect(weekCompliance([person(1), person(2)], weekly, week)).toBe(75);
  });

  it("counts people with no hours as 0%", () => {
    expect(weekCompliance([person(1), person(2)], hours({ 1: { [week]: 45 } }), week)).toBe(50);
  });

  it("leaves out people who had not registered yet, and is null when nobody counts", () => {
    const people = [person(1), person(2, "2026-06-01")];
    expect(weekCompliance(people, hours({ 1: { [week]: 45 } }), week)).toBe(100);
    expect(weekCompliance([person(2, "2026-06-01")], hours({}), week)).toBeNull();
  });
});

describe("buildTrend", () => {
  it("returns the last 12 weeks oldest first, each against the same week a year earlier", () => {
    const weekly = hours({ 1: { [week]: 45, [addWeeks(week, -52)]: 22.5 } });
    const trend = buildTrend([person(1)], weekly, week);
    expect(trend).toHaveLength(TREND_WEEKS);
    expect(trend[0].week).toBe(addWeeks(week, -11));
    expect(trend[TREND_WEEKS - 1]).toEqual({ week, thisYear: 100, lastYear: 50 });
  });
});
