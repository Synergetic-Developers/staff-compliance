import { describe, expect, it, vi } from "vitest";

// These fixtures use real 2026 dates; holidays.test.ts covers the holiday rules.
vi.mock("./holidays", () => ({ HOLIDAYS: new Set<string>() }));

import { resolvePeriod } from "./period";
import { buildWorkload, overloadHours, periodsEnding, type WorkloadPerson } from "./workload";

const H = 3600;
const WEEKS = periodsEnding(resolvePeriod("week", "2026-03-30"));

const person = (id: number, extra: Partial<WorkloadPerson> = {}): WorkloadPerson => ({
  id,
  email: `p${id}@example.com`,
  name: `Person ${id}`,
  title: null,
  registeredOn: "2025-01-01",
  division: "Civil",
  department: null,
  jobTitle: null,
  executingDivision: null,
  dutyStation: null,
  subsidiary: null,
  timeApprover: null,
  divisionLead: "Lead A",
  ...extra,
});

/** Seconds per period, oldest first, from hours given newest (the selected period) first. */
const series = (...hours: number[]) => WEEKS.map((_, i) => (hours[WEEKS.length - 1 - i] ?? 0) * H);

describe("periods", () => {
  it("lists the 12 periods ending with the selected one, a day skipping weekends", () => {
    expect(WEEKS).toHaveLength(12);
    expect(WEEKS.at(-1)?.from).toBe("2026-03-30");
    expect(WEEKS[0].from).toBe("2026-01-12");
    const days = periodsEnding(resolvePeriod("day", "2026-03-30"), 2); // a Monday
    expect(days.map((d) => d.from)).toEqual(["2026-03-27", "2026-03-30"]);
  });

  it("scales the 50 h week to days and months", () => {
    expect(overloadHours(WEEKS[0])).toBe(50);
    expect(overloadHours(resolvePeriod("day", "2026-03-30"))).toBe(10);
    expect(overloadHours(resolvePeriod("month", "2026-04-01"))).toBe(220); // 22 working days
  });
});

describe("buildWorkload (week)", () => {
  const result = buildWorkload(
    [
      { person: person(1), seconds: series(52, 51, 50, 40) }, // overloaded 3 weeks running
      { person: person(2), seconds: series(50, 30) }, // overloaded this week only
      { person: person(3, { division: null }), seconds: series(47) }, // stretched, no division
      { person: person(4), seconds: [] }, // logged nothing
    ],
    WEEKS,
  );

  it("summarises the week", () => {
    expect(result.staff).toBe(4);
    expect(result.avgHours).toBe(37.3); // (52 + 50 + 47 + 0) / 4
    expect(result.overloaded).toBe(2);
    expect(result.previousOverloaded).toBe(1);
    expect(result.burnout).toBe(1);
    expect(result.overtimeHours).toBe(7 + 5 + 2);
  });

  it("buckets people by hours, the upper bound exclusive", () => {
    const count = (label: string) => result.distribution.find((b) => b.label === label)?.count;
    expect(count("<20 hrs")).toBe(1);
    expect(count("45–50 hrs")).toBe(1);
    expect(count("50–55 hrs")).toBe(2);
    expect(result.distribution.reduce((s, b) => s + b.count, 0)).toBe(4);
  });

  it("counts overloaded people per week, oldest first", () => {
    expect(result.trend).toHaveLength(12);
    expect(result.trend.at(-1)).toMatchObject({ from: "2026-03-30", label: "W14", count: 2 });
    expect(result.trend.at(-3)?.count).toBe(1);
  });

  it("groups with the lead and puts 'Not set' last", () => {
    expect(result.groups.division.map((g) => g.name)).toEqual(["Civil", "Not set"]);
    expect(result.groups.division[0]).toMatchObject({ lead: "Lead A", staff: 3, overloaded: 2 });
    expect(result.groups.department[0].lead).toBeNull();
  });

  it("lists overloaded people, longest streak first", () => {
    expect(result.watch.map((w) => [w.id, w.periodsOver, w.status])).toEqual([
      [1, 3, "burnout"],
      [2, 1, "watch"],
    ]);
    expect(result.watch[0].lastPeriods).toEqual([40, 50, 51, 52]);
  });
});

describe("buildWorkload (day)", () => {
  const days = periodsEnding(resolvePeriod("day", "2026-03-30"), 3);
  const result = buildWorkload([{ person: person(1), seconds: [10 * H, 11 * H, 9.5 * H] }], days);

  it("uses the day's 9 h expected and 10 h overload", () => {
    expect(result).toMatchObject({ expectedHours: 9, overloadHours: 10, overloaded: 0, previousOverloaded: 1 });
    expect(result.distribution.map((b) => b.label)).toEqual([
      "<4 hrs",
      "4–6 hrs",
      "6–8 hrs",
      "8–9 hrs",
      "9–10 hrs",
      "10–11 hrs",
      "11+ hrs",
    ]);
    expect(result.trend.map((t) => t.label)).toEqual(["26 Mar", "27 Mar", "30 Mar"]);
  });
});
