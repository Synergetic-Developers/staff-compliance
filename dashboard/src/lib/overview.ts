// Pure compliance logic for the Overview pages. No DB or framework imports so it
// runs on the server (API route) and the client (week labels) and is unit-testable.

import type { TrendPoint } from "./dashboard";
import type { Period, PeriodBounds } from "./period";

export const EXPECTED_HOURS = 45;
export const COMPLIANT_PERCENT = 70;
export const LOOKBACK_WEEKS = 52;

const DAY_MS = 86_400_000;

// ---- Weeks (ISO: Monday–Sunday). Dates are "YYYY-MM-DD" strings, maths done in UTC.

const toMs = (date: string) => Date.parse(`${date}T00:00:00Z`);
const toDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function mondayOf(date: string): string {
  const ms = toMs(date);
  const weekday = (new Date(ms).getUTCDay() + 6) % 7; // Mon = 0
  return toDate(ms - weekday * DAY_MS);
}

export const addDays = (date: string, days: number) => toDate(toMs(date) + days * DAY_MS);

export const addWeeks = (monday: string, weeks: number) => addDays(monday, weeks * 7);

export const weekEnd = (monday: string) => toDate(toMs(monday) + 6 * DAY_MS);

export function isoWeekNumber(monday: string): number {
  const thursday = new Date(toMs(monday) + 3 * DAY_MS);
  const firstThursday = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 4));
  const week1Monday =
    firstThursday.getTime() - ((firstThursday.getUTCDay() + 6) % 7) * DAY_MS;
  return Math.round((thursday.getTime() - week1Monday) / (7 * DAY_MS)) + 1;
}

/** "Week 14 · 30 Mar – 5 Apr 2026" */
export function formatWeek(monday: string): string {
  const fmt = (date: string, withYear: boolean) =>
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      ...(withYear ? { year: "numeric" } : {}),
      timeZone: "UTC",
    }).format(new Date(toMs(date)));
  return `Week ${isoWeekNumber(monday)} · ${fmt(monday, false)} – ${fmt(weekEnd(monday), true)}`;
}

/** Selectable weeks, newest first, starting at the last completed week. */
export function weekOptions(today: string, count = LOOKBACK_WEEKS): string[] {
  const latest = addWeeks(mondayOf(today), -1);
  return Array.from({ length: count }, (_, i) => addWeeks(latest, -i));
}

// ---- Org units: the divisions and departments written in the staff table. A unit's id is its
// (trimmed) name, so stored role grants and profiles stay readable. Matching ignores case.

export interface OrgUnit {
  id: string; // the unit's name, as written in the staff table
  name: string;
  divisionId?: string | null;
}

export interface OrgUnits {
  divisions: OrgUnit[];
  departments: OrgUnit[];
}

/** Staff cells are typed by hand, so "Electrical " and "electrical" are the same unit. */
const unitKey = (name: string | null) => name?.trim().toLowerCase() ?? null;

/** One staff-table (division, department) pair and how many people carry it. */
export interface StaffUnitRow {
  division: string | null;
  department: string | null;
  staff: number;
}

export function deriveOrgUnits(rows: readonly StaffUnitRow[]): OrgUnits {
  const byName = (a: OrgUnit, b: OrgUnit) => a.name.localeCompare(b.name);
  const first = new Map<string, string>(); // key -> first spelling seen
  const spell = (name: string) => first.get(unitKey(name)!) ?? (first.set(unitKey(name)!, name), name);

  const divisionNames = new Set<string>();
  // department -> division -> people, to pick the division most of its people sit in
  const votes = new Map<string, Map<string, number>>();
  for (const r of rows) {
    const division = r.division && spell(r.division);
    const department = r.department && spell(r.department);
    if (division) divisionNames.add(division);
    if (department) {
      const v = votes.get(department) ?? new Map<string, number>();
      if (division) v.set(division, (v.get(division) ?? 0) + r.staff);
      votes.set(department, v);
    }
  }

  const divisions = [...divisionNames].map((name) => ({ id: name, name })).sort(byName);
  const departments = [...votes]
    .map(([name, v]) => {
      const [parent] = [...v].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? [null];
      return { id: name, name, divisionId: parent };
    })
    .sort(byName);
  return { divisions, departments };
}

export function resolveOrg(
  person: Pick<KimaiStaff, "division" | "department">,
  org: OrgUnits,
): { division: OrgUnit | null; department: OrgUnit | null } {
  const find = (units: OrgUnit[], name: string | null) => units.find((u) => unitKey(u.id) === unitKey(name)) ?? null;
  const department = find(org.departments, person.department);
  const division =
    find(org.divisions, person.division) ?? (department?.divisionId ? find(org.divisions, department.divisionId) : null);
  return { division, department };
}

// ---- Compliance

export interface KimaiStaff {
  id: number;
  email: string;
  name: string;
  title: string | null;
  registeredOn: string | null; // YYYY-MM-DD
  /** From the staff table, matched on email; null when the user has no staff row or the cell is blank. */
  division: string | null;
  department: string | null;
}

export interface StaffRow {
  id: number;
  name: string;
  title: string | null;
  divisionId: string | null;
  divisionName: string | null;
  departmentId: string | null;
  departmentName: string | null;
  hours: number;
  compliance: number;
  compliant: boolean;
  nonCompliantWeeks: number;
}

/** Seconds logged → whole-percent of the target (floored so 69.9% is never shown as 70%). The target defaults to one week. */
export const toPercent = (seconds: number, expectedHours = EXPECTED_HOURS) =>
  expectedHours > 0 ? Math.floor((seconds * 100) / (expectedHours * 3600)) : 0; // 0 hours: a holiday

/** Bar colour band: High 100%+, Ok 70–99%, Low below 70% (matches the Figma legend). */
export const complianceBand = (percent: number): "high" | "ok" | "low" =>
  percent >= 100 ? "high" : percent >= COMPLIANT_PERCENT ? "ok" : "low";

/**
 * weekly: Monday → seconds logged, for one person; it drives the non-compliant streak ending at `week`.
 * `period` replaces the selected week's figures when a day or a month is shown instead.
 */
export function buildStaffRow(
  person: KimaiStaff,
  weekly: ReadonlyMap<string, number> | undefined,
  week: string,
  org: { division: OrgUnit | null; department: OrgUnit | null },
  period?: { seconds: number; expectedHours: number },
): StaffRow {
  const seconds = period?.seconds ?? weekly?.get(week) ?? 0;
  const compliance = toPercent(seconds, period?.expectedHours);
  const compliant = compliance >= COMPLIANT_PERCENT;

  // Weeks before the account existed don't count against the person.
  const firstWeek = person.registeredOn ? mondayOf(person.registeredOn) : null;
  let nonCompliantWeeks = 0;
  if (!compliant) {
    for (let i = 0; i < LOOKBACK_WEEKS; i++) {
      const w = addWeeks(week, -i);
      if (firstWeek && w < firstWeek) break;
      if (toPercent(weekly?.get(w) ?? 0) >= COMPLIANT_PERCENT) break;
      nonCompliantWeeks++;
    }
  }

  return {
    id: person.id,
    name: person.name,
    title: person.title,
    divisionId: org.division?.id ?? null,
    divisionName: org.division?.name ?? null,
    departmentId: org.department?.id ?? null,
    departmentName: org.department?.name ?? null,
    hours: Math.round((seconds / 3600) * 10) / 10,
    compliance,
    compliant,
    nonCompliantWeeks,
  };
}

/** Mean compliance, each person capped at 100% so over-logging can't hide a gap elsewhere. */
export function averageCompliance(rows: readonly { compliance: number }[]): number | null {
  if (rows.length === 0) return null;
  const total = rows.reduce((sum, r) => sum + Math.min(r.compliance, 100), 0);
  return Math.round(total / rows.length);
}

export interface DepartmentSummary {
  id: string;
  name: string;
  staffCount: number;
  compliance: number;
}

function breakdownBy(
  rows: readonly StaffRow[],
  unit: (row: StaffRow) => { id: string | null; name: string | null },
): DepartmentSummary[] {
  const groups = new Map<string, { name: string; rows: StaffRow[] }>();
  for (const row of rows) {
    const { id, name } = unit(row);
    if (!id || !name) continue;
    const group = groups.get(id) ?? { name, rows: [] };
    group.rows.push(row);
    groups.set(id, group);
  }
  return [...groups.entries()]
    .map(([id, g]) => ({
      id,
      name: g.name,
      staffCount: g.rows.length,
      compliance: averageCompliance(g.rows) ?? 0,
    }))
    .sort((a, b) => b.compliance - a.compliance || a.name.localeCompare(b.name));
}

export const departmentBreakdown = (rows: readonly StaffRow[]) =>
  breakdownBy(rows, (r) => ({ id: r.departmentId, name: r.departmentName }));

export const divisionBreakdown = (rows: readonly StaffRow[]) =>
  breakdownBy(rows, (r) => ({ id: r.divisionId, name: r.divisionName }));

// ---- API shape

export type OverviewScope =
  | { kind: "all" }
  | { kind: "division"; id: string; name: string }
  | {
      kind: "department";
      id: string;
      name: string;
      divisionId: string | null;
      divisionName: string | null;
    };

export interface OverviewResponse {
  scope: OverviewScope;
  period: Period;
  bounds: PeriodBounds;
  staff: StaffRow[];
  compliance: number | null;
  previousCompliance: number | null;
  departments: DepartmentSummary[];
  /** Compliance of this division or department over the last 12 periods, oldest first; empty for all staff. */
  trend: TrendPoint[];
}
