// Pure aggregation for the Dashboard. No DB or framework imports so it is unit-testable and
// the response types are shared by the API route and the client.

import {
  addDays,
  EXPECTED_HOURS,
  toPercent,
  type DepartmentSummary,
  type KimaiStaff,
} from "./overview";
import { periodExpectedHours, type Period, type PeriodBounds } from "./period";
import type { ProjectRow } from "./projects";
import { periodsEnding, shortLabel } from "./workload";

export interface TrendPoint {
  from: string; // first day of the day, week or month, YYYY-MM-DD
  label: string; // axis label: "2 Apr", "W14" or "Apr"
  thisYear: number | null;
  lastYear: number | null;
}

export interface DashboardResponse {
  period: Period;
  bounds: PeriodBounds;
  staff: number;
  divisionCount: number;
  hours: number;
  expectedHours: number;
  divisionsBelow: number;
  compliance: number | null;
  previousCompliance: number | null;
  trend: TrendPoint[];
  divisions: DepartmentSummary[];
  departments: DepartmentSummary[];
  /** Biggest first, each with its share of all hours logged that week. */
  projects: ProjectRow[];
}

type DailySeconds = ReadonlyMap<number, ReadonlyMap<string, number>>;

/**
 * Mean compliance over a period ending on `to`, each person capped at 100% (same rule as the
 * Overview pages). People who had not registered by then are left out, so a year-old period isn't
 * dragged down by staff who didn't exist. null when nobody counts.
 */
export function meanCompliance(
  people: readonly KimaiStaff[],
  secondsOf: (userId: number) => number,
  to: string,
  expectedHours = EXPECTED_HOURS,
): number | null {
  const present = people.filter((p) => !p.registeredOn || p.registeredOn <= to);
  if (present.length === 0) return null;
  const total = present.reduce(
    (sum, p) => sum + Math.min(toPercent(secondsOf(p.id), expectedHours), 100),
    0,
  );
  return Math.round(total / present.length);
}

/** Mean compliance over one day, week or month, from per-day seconds. */
export function periodCompliance(
  people: readonly KimaiStaff[],
  daily: DailySeconds,
  period: Period,
): number | null {
  const secondsOf = (id: number) => {
    let total = 0;
    const days = daily.get(id);
    if (days) for (let d = period.from; d <= period.to; d = addDays(d, 1)) total += days.get(d) ?? 0;
    return total;
  };
  return meanCompliance(people, secondsOf, period.to, periodExpectedHours(period));
}

/** One point per period (a day, week or month, as selected) for the 12 periods ending with `period`, oldest first. */
export function buildTrend(
  period: Period,
  thisYear: (p: Period) => number | null,
  lastYear: (p: Period) => number | null,
): TrendPoint[] {
  return periodsEnding(period).map((p) => ({
    from: p.from,
    label: shortLabel(p),
    thisYear: thisYear(p),
    lastYear: lastYear(p),
  }));
}
