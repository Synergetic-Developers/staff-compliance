// Day / week / month periods for the period picker and the APIs behind it. Pure, so it runs on
// the server (validation, targets) and the client (labels, selectable dates) and is unit-testable.
// Dates are "YYYY-MM-DD" strings, maths done in UTC. Only completed periods can be picked.

import { HOLIDAYS } from "./holidays";
import { addMonths } from "./month-grid";
import {
  addDays,
  addWeeks,
  EXPECTED_HOURS,
  formatWeek,
  isoWeekNumber,
  LOOKBACK_WEEKS,
  mondayOf,
  weekEnd,
} from "./overview";

export type PeriodMode = "day" | "week" | "month";
export const PERIOD_MODES: readonly PeriodMode[] = ["day", "week", "month"];

export interface Period {
  mode: PeriodMode;
  from: string; // first day
  to: string; // last day, inclusive
}

/** What the page URL and the API carry: the mode and any date inside the period. Both optional (newest week). */
export interface PeriodParams {
  mode?: PeriodMode;
  date?: string;
}

/** Newest and oldest dates that may be picked. */
export interface PeriodBounds {
  min: string;
  max: string;
}

const HOURS_PER_DAY = EXPECTED_HOURS / 5;

export const isWeekday = (date: string) => {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day !== 0 && day !== 6;
};

/** A weekday that is not a public holiday: the days people are expected to log hours. */
export const isWorkingDay = (date: string) => isWeekday(date) && !HOLIDAYS.has(date);

/** The period of `mode` that contains `date`. */
export function resolvePeriod(mode: PeriodMode, date: string): Period {
  if (mode === "day") return { mode, from: date, to: date };
  if (mode === "week") {
    const monday = mondayOf(date);
    return { mode, from: monday, to: weekEnd(monday) };
  }
  const month = date.slice(0, 7);
  return { mode, from: `${month}-01`, to: addDays(`${addMonths(month, 1)}-01`, -1) };
}

/** The same kind of period one step earlier (-1) or later (1). A day steps over weekends and holidays. */
export function shiftPeriod(period: Period, step: 1 | -1): Period {
  if (period.mode === "week") return resolvePeriod("week", addWeeks(period.from, step));
  if (period.mode === "month") {
    return resolvePeriod("month", `${addMonths(period.from.slice(0, 7), step)}-01`);
  }
  let day = addDays(period.from, step);
  while (!isWorkingDay(day)) day = addDays(day, step);
  return resolvePeriod("day", day);
}

/** The same period a year earlier: 12 months back, or 52 weeks (which keeps a day's weekday). */
export function yearEarlier(period: Period): Period {
  if (period.mode === "month") {
    return resolvePeriod("month", `${addMonths(period.from.slice(0, 7), -12)}-01`);
  }
  return resolvePeriod(period.mode, addWeeks(period.from, -52));
}

/** Yesterday is the newest pick; the oldest is the start of the oldest selectable week. */
export const periodBounds = (today: string): PeriodBounds => ({
  min: addWeeks(mondayOf(today), -LOOKBACK_WEEKS),
  max: addDays(today, -1),
});

export function isSelectable(period: Period, bounds: PeriodBounds): boolean {
  if (period.to > bounds.max || period.to < bounds.min) return false;
  if (period.mode === "day") return isWorkingDay(period.from);
  if (period.mode === "week") return period.from >= bounds.min;
  return true; // a month may start before `min`: its data is simply there
}

/** The newest period of `mode` that is complete. */
export function latestPeriod(mode: PeriodMode, bounds: PeriodBounds): Period {
  const period = resolvePeriod(mode, bounds.max);
  return period.to > bounds.max || (mode === "day" && !isWorkingDay(period.from))
    ? shiftPeriod(period, -1)
    : period;
}

/** From the request's `mode` and `date`: the newest period when no date is given, null when it can't be picked. */
export function periodFromParams(
  mode: PeriodMode,
  date: string | undefined,
  bounds: PeriodBounds,
): Period | null {
  const period = date ? resolvePeriod(mode, date) : latestPeriod(mode, bounds);
  return isSelectable(period, bounds) ? period : null;
}

/** The last fully completed week that does not end after the period. Weekly trends stop there. */
export function lastFullWeek(period: Period, bounds: PeriodBounds): string {
  const monday = mondayOf(period.to);
  return weekEnd(monday) <= bounds.max ? monday : addWeeks(monday, -1);
}

export function workingDays(period: Period): number {
  let days = 0;
  for (let day = period.from; day <= period.to; day = addDays(day, 1)) if (isWorkingDay(day)) days++;
  return days;
}

/** The hours one person is expected to log in the period: 9 a working day, so 45 for a full week, less holidays. */
export const periodExpectedHours = (period: Period) => workingDays(period) * HOURS_PER_DAY;

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

/** "Thu 2 Apr 2026", "Week 14 · 30 Mar – 5 Apr 2026" or "April 2026". */
export function formatPeriod(period: Period): string {
  if (period.mode === "week") return formatWeek(period.from);
  if (period.mode === "month") return format(period.from, { month: "long", year: "numeric" });
  const weekday = format(period.from, { weekday: "short" });
  return `${weekday} ${format(period.from, { day: "numeric", month: "short", year: "numeric" })}`;
}

/** Short form for a sentence: "Week 14", "Thu 2 Apr 2026", "April 2026". */
export const periodName = (period: Period) =>
  period.mode === "week" ? `Week ${isoWeekNumber(period.from)}` : formatPeriod(period);

/** What the previous period is called in "+3 pts vs …". */
export const PREVIOUS_LABEL: Record<PeriodMode, string> = {
  day: "previous day",
  week: "last week",
  month: "last month",
};
