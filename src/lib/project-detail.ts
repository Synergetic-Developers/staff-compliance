// Pure aggregation for the project detail page. No DB or framework imports so it is
// unit-testable and the response types are shared by the API route and the client.

import { addWeeks, isoWeekNumber, mondayOf, weekEnd } from "./overview";
import { formatPeriod, type Period, type PeriodBounds } from "./period";

/** Seconds one person logged on the project on one day. Already limited to people the viewer may see. */
export interface ProjectDayRow {
  userId: number;
  date: string; // YYYY-MM-DD
  seconds: number;
  billableSeconds: number;
}

export interface ProjectPersonInfo {
  name: string;
  title: string | null;
  departmentId: string | null;
  departmentName: string | null;
}

export interface ProjectPerson extends ProjectPersonInfo {
  id: number;
  hours: number;
  billableHours: number;
  /** Percent of the project's hours in the period, one decimal. */
  share: number;
}

/** One bar: hours, split into billable and the rest. */
export interface HoursBucket {
  label: string;
  billable: number;
  nonBillable: number;
}

export interface ProjectDetailSummary {
  hours: number;
  /** Hours minus the same project's hours in the previous period. */
  hoursChange: number;
  billableHours: number;
  billablePercent: number;
  peopleLogged: number;
  staff: number;
  /** Whole percent of every hour logged in the period. */
  sharePercent: number;
  totalHours: number;
}

export interface ProjectDetailResponse {
  period: Period;
  bounds: PeriodBounds;
  name: string;
  summary: ProjectDetailSummary;
  byDay: { title: string; buckets: HoursBucket[] };
  byWeek: HoursBucket[];
  people: ProjectPerson[];
}

export const TREND_WEEKS = 12;

/** The project name from a URL segment. Next hands it over as it appears in the URL; a bare "%" is not a valid escape. */
export function decodeProjectName(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

const toHours = (seconds: number) => Math.round(seconds / 3600);
const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

const between = (rows: readonly ProjectDayRow[], from: string, to: string) =>
  rows.filter((r) => r.date >= from && r.date <= to);

const sum = (rows: readonly ProjectDayRow[]) => ({
  seconds: rows.reduce((total, r) => total + r.seconds, 0),
  billable: rows.reduce((total, r) => total + r.billableSeconds, 0),
});

function bucket(label: string, rows: readonly ProjectDayRow[]): HoursBucket {
  const { seconds, billable } = sum(rows);
  const total = toHours(seconds);
  const billableHours = Math.min(toHours(billable), total);
  return { label, billable: billableHours, nonBillable: total - billableHours };
}

/** A month shows its days; a day or a week shows the whole week it falls in. */
function dayChartRange(period: Period) {
  if (period.mode === "month") return { from: period.from, to: period.to };
  const monday = mondayOf(period.to);
  return { from: monday, to: weekEnd(monday) };
}

/** The dates the query must cover: the period, the one before it, the day chart and the weekly trend. */
export function seriesRange(period: Period, previous: Period, trendWeek: string) {
  const days = dayChartRange(period);
  return {
    from: [previous.from, period.from, days.from, addWeeks(trendWeek, -(TREND_WEEKS - 1))].sort()[0],
    to: [period.to, days.to, weekEnd(trendWeek)].sort().reverse()[0],
  };
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const weekdayIndex = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

/** Always seven bars, Mon to Sun (Figma). A month adds up each weekday across the month. */
export function buildByDay(rows: readonly ProjectDayRow[], period: Period) {
  const { from, to } = dayChartRange(period);
  const inRange = between(rows, from, to);
  const buckets = WEEKDAYS.map((label, i) => bucket(label, inRange.filter((r) => weekdayIndex(r.date) === i)));
  const title =
    period.mode === "month" ? formatPeriod(period) : `Week ${isoWeekNumber(mondayOf(period.to))}`;
  return { title: `Hours by day · ${title}`, buckets };
}

/** The `weeks` ISO weeks ending with the week that starts on `lastMonday`. */
export function buildByWeek(rows: readonly ProjectDayRow[], lastMonday: string, weeks = TREND_WEEKS) {
  return Array.from({ length: weeks }, (_, i) => {
    const monday = addWeeks(lastMonday, i - (weeks - 1));
    return bucket(`W${isoWeekNumber(monday)}`, between(rows, monday, weekEnd(monday)));
  });
}

/** People who logged in the period, most hours first. `rows` must already be limited to the period. */
export function buildPeople(
  rows: readonly ProjectDayRow[],
  info: ReadonlyMap<number, ProjectPersonInfo>,
): ProjectPerson[] {
  const byUser = new Map<number, { seconds: number; billable: number }>();
  for (const r of rows) {
    const t = byUser.get(r.userId) ?? { seconds: 0, billable: 0 };
    t.seconds += r.seconds;
    t.billable += r.billableSeconds;
    byUser.set(r.userId, t);
  }
  const total = sum(rows).seconds;
  return [...byUser.entries()]
    .filter(([id, t]) => t.seconds > 0 && info.has(id))
    .map(([id, t]) => ({
      ...info.get(id)!,
      id,
      hours: toHours(t.seconds),
      billableHours: toHours(t.billable),
      share: total > 0 ? Math.round((t.seconds / total) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name));
}

export function buildDetailSummary(
  rows: readonly ProjectDayRow[],
  period: Period,
  previous: Period,
  staff: number,
  totalSeconds: number,
): ProjectDetailSummary {
  const inPeriod = between(rows, period.from, period.to);
  const now = sum(inPeriod);
  const before = sum(between(rows, previous.from, previous.to));
  return {
    hours: toHours(now.seconds),
    hoursChange: toHours(now.seconds) - toHours(before.seconds),
    billableHours: toHours(now.billable),
    billablePercent: percent(now.billable, now.seconds),
    peopleLogged: new Set(inPeriod.filter((r) => r.seconds > 0).map((r) => r.userId)).size,
    staff,
    sharePercent: percent(now.seconds, totalSeconds),
    totalHours: toHours(totalSeconds),
  };
}
