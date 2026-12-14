// Pure aggregation for the Dashboard. No DB or framework imports so it is unit-testable and
// the response types are shared by the API route and the client.

import {
  addWeeks,
  EXPECTED_HOURS,
  toPercent,
  weekEnd,
  type DepartmentSummary,
  type KimaiStaff,
} from "./overview";
import type { Period, PeriodBounds } from "./period";
import type { ProjectRow } from "./projects";

export const TREND_WEEKS = 12;
const YEAR_WEEKS = 52;
/** Weeks of history the trend needs: its own span, plus the same span a year earlier. */
export const TREND_HISTORY_WEEKS = TREND_WEEKS + YEAR_WEEKS;

export interface TrendPoint {
  week: string; // Monday, YYYY-MM-DD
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

type WeeklySeconds = ReadonlyMap<number, ReadonlyMap<string, number>>;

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

export const weekCompliance = (people: readonly KimaiStaff[], weekly: WeeklySeconds, week: string) =>
  meanCompliance(people, (id) => weekly.get(id)?.get(week) ?? 0, weekEnd(week));

/** The TREND_WEEKS weeks ending with `week`, oldest first, each against the same week a year earlier. */
export function buildTrend(
  people: readonly KimaiStaff[],
  weekly: WeeklySeconds,
  week: string,
): TrendPoint[] {
  return Array.from({ length: TREND_WEEKS }, (_, i) => {
    const w = addWeeks(week, i - (TREND_WEEKS - 1));
    return {
      week: w,
      thisYear: weekCompliance(people, weekly, w),
      lastYear: weekCompliance(people, weekly, addWeeks(w, -YEAR_WEEKS)),
    };
  });
}
