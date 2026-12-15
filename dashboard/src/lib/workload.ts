// Pure aggregation for the Workload page. No DB or framework imports so it is unit-testable
// and the response types are shared by the API route and the client.

import { EXPECTED_HOURS, isoWeekNumber, type KimaiStaff } from "./overview";
import { periodExpectedHours, shiftPeriod, type Period, type PeriodBounds } from "./period";

/** A full week at or above this is "overloaded" (user's rule: 45 h expected, 50 h+ overloaded). Days and months scale it. */
export const OVERLOAD_HOURS = 50;
/** Overloaded this many periods in a row is a burnout risk. */
export const BURNOUT_PERIODS = 3;
/** Periods of history: the trend chart, and the longest streak that can be counted. */
export const TREND_PERIODS = 12;

export type LoadBand = "under" | "within" | "stretched" | "over";

/** Histogram buckets for a 45 h week: [lower bound, band]. Each runs up to the next one's lower bound. */
const BUCKETS: [number, LoadBand][] = [
  [0, "under"],
  [20, "under"],
  [30, "within"],
  [40, "within"],
  [EXPECTED_HOURS, "stretched"],
  [OVERLOAD_HOURS, "over"],
  [55, "over"],
];

export const GROUP_KEYS = ["division", "executingDivision", "department", "dutyStation", "subsidiary"] as const;
export type GroupKey = (typeof GROUP_KEYS)[number];

/** KimaiStaff with the extra staff-table columns. division/department are the resolved org unit names. */
export interface WorkloadPerson extends KimaiStaff {
  jobTitle: string | null;
  executingDivision: string | null;
  dutyStation: string | null;
  subsidiary: string | null;
  timeApprover: string | null;
  divisionLead: string | null;
}

export interface WorkloadGroup {
  name: string;
  /** Most common "Division Lead" of the group's people; only filled when grouped by division. */
  lead: string | null;
  staff: number;
  avgHours: number;
  overtimeHours: number;
  overloaded: number;
}

export interface WatchRow {
  id: number;
  name: string;
  title: string | null;
  division: string | null;
  department: string | null;
  dutyStation: string | null;
  hours: number;
  /** Overloaded periods in a row ending with the selected one, at most TREND_PERIODS. */
  periodsOver: number;
  /** Whole hours for the last 4 periods, oldest first. */
  lastPeriods: number[];
  timeApprover: string | null;
  status: "burnout" | "watch";
}

export interface WorkloadResponse {
  period: Period;
  bounds: PeriodBounds;
  expectedHours: number;
  overloadHours: number;
  staff: number;
  avgHours: number;
  previousAvgHours: number;
  overloaded: number;
  previousOverloaded: number;
  burnout: number;
  overtimeHours: number;
  distribution: { label: string; band: LoadBand; count: number }[];
  /** Overloaded people per period, oldest first, ending with the selected one. */
  trend: { from: string; label: string; count: number }[];
  groups: Record<GroupKey, WorkloadGroup[]>;
  total: WorkloadGroup;
  /** Everyone overloaded in the period, longest streak first. */
  watch: WatchRow[];
}

/** The `count` periods of the same kind ending with `period`, oldest first. */
export function periodsEnding(period: Period, count = TREND_PERIODS): Period[] {
  const periods = [period];
  while (periods.length < count) periods.unshift(shiftPeriod(periods[0], -1));
  return periods;
}

/** Overload threshold for a period: the weekly 50 h scaled by its working days (a day is 10 h). */
export const overloadHours = (period: Period) => Math.round((periodExpectedHours(period) * OVERLOAD_HOURS) / EXPECTED_HOURS);

const shortFormat = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

/** Trend axis label: "W14", "2 Apr" or "Apr". */
export const shortLabel = (p: Period) =>
  p.mode === "week"
    ? `W${isoWeekNumber(p.from)}`
    : shortFormat(p.from, p.mode === "day" ? { day: "numeric", month: "short" } : { month: "short" });

const round1 = (n: number) => Math.round(n * 10) / 10;
const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);

function mostCommon(values: (string | null)[]): string | null {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null;
}

const NOT_SET = "Not set";

/**
 * people: everyone the viewer may see, each with seconds logged in each of `periods`.
 * periods: oldest first (see periodsEnding); the last one is the selected period.
 */
export function buildWorkload(
  people: readonly { person: WorkloadPerson; seconds: readonly number[] }[],
  periods: readonly Period[],
): Omit<WorkloadResponse, "period" | "bounds"> {
  const last = periods.length - 1;
  const period = periods[last];
  const expected = periodExpectedHours(period);
  const limits = periods.map(overloadHours);
  const scale = expected / EXPECTED_HOURS;
  const overtime = (h: number) => Math.max(0, h - expected);

  const rows = people.map(({ person, seconds }) => {
    const hours = periods.map((_, i) => (seconds[i] ?? 0) / 3600);
    let periodsOver = 0;
    while (periodsOver <= last && hours[last - periodsOver] >= limits[last - periodsOver]) periodsOver++;
    return { person, hours, now: hours[last], periodsOver };
  });
  const now = rows.map((r) => r.now);
  const previous = last > 0 ? rows.map((r) => r.hours[last - 1]) : [];

  const summarise = (name: string, lead: string | null, hours: number[]): WorkloadGroup => ({
    name,
    lead,
    staff: hours.length,
    avgHours: round1(mean(hours)),
    overtimeHours: Math.round(hours.reduce((sum, h) => sum + overtime(h), 0)),
    overloaded: hours.filter((h) => h >= limits[last]).length,
  });

  const edges = BUCKETS.map(([from]) => Math.round(from * scale));
  const distribution = BUCKETS.map(([, band], i) => {
    const [from, to = Infinity] = [edges[i], edges[i + 1]];
    const label = i === 0 ? `<${to} hrs` : to === Infinity ? `${from}+ hrs` : `${from}–${to} hrs`;
    return { label, band, count: now.filter((h) => h >= from && h < to).length };
  });

  const trend = periods.map((p, i) => ({
    from: p.from,
    label: shortLabel(p),
    count: rows.filter((r) => r.hours[i] >= limits[i]).length,
  }));

  const groupBy = (key: GroupKey): WorkloadGroup[] => {
    const groups = new Map<string, typeof rows>();
    for (const r of rows) {
      const name = r.person[key] ?? NOT_SET;
      groups.set(name, [...(groups.get(name) ?? []), r]);
    }
    return [...groups]
      .map(([name, members]) =>
        summarise(
          name,
          key === "division" ? mostCommon(members.map((m) => m.person.divisionLead)) : null,
          members.map((m) => m.now),
        ),
      )
      .sort((a, b) => Number(a.name === NOT_SET) - Number(b.name === NOT_SET) || b.staff - a.staff || a.name.localeCompare(b.name));
  };

  const watch: WatchRow[] = rows
    .filter((r) => r.periodsOver > 0)
    .sort((a, b) => b.periodsOver - a.periodsOver || b.now - a.now || a.person.name.localeCompare(b.person.name))
    .map(({ person, hours, now: h, periodsOver }) => ({
      id: person.id,
      name: person.name,
      title: person.jobTitle ?? person.title,
      division: person.division,
      department: person.department,
      dutyStation: person.dutyStation,
      hours: round1(h),
      periodsOver,
      lastPeriods: hours.slice(-4).map(Math.round),
      timeApprover: person.timeApprover,
      status: periodsOver >= BURNOUT_PERIODS ? "burnout" : "watch",
    }));

  const total = summarise("Total", null, now);
  return {
    expectedHours: expected,
    overloadHours: limits[last],
    staff: rows.length,
    avgHours: total.avgHours,
    previousAvgHours: round1(mean(previous)),
    overloaded: total.overloaded,
    previousOverloaded: last > 0 ? rows.filter((r) => r.hours[last - 1] >= limits[last - 1]).length : 0,
    burnout: rows.filter((r) => r.periodsOver >= BURNOUT_PERIODS).length,
    overtimeHours: total.overtimeHours,
    distribution,
    trend,
    groups: Object.fromEntries(GROUP_KEYS.map((key) => [key, groupBy(key)])) as Record<GroupKey, WorkloadGroup[]>,
    total,
    watch,
  };
}
