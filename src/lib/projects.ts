// Pure aggregation for the Projects page. No DB or framework imports so it is unit-testable
// and the response types are shared by the API route and the client.

import type { Period, PeriodBounds } from "./period";

/** Seconds one person logged on one project in the selected period. */
export interface ProjectUsage {
  projectName: string;
  userId: number;
  seconds: number;
  billableSeconds: number;
}

export interface ProjectRow {
  name: string;
  /** Division whose people logged the most hours on the project (Kimai projects have no owner). */
  lead: string | null;
  hours: number;
  billableHours: number;
  people: number;
  /** Whole percent of all hours logged in the period. */
  share: number;
}

export interface ProjectsSummary {
  hours: number;
  expectedHours: number;
  billableHours: number;
  billablePercent: number;
  peopleLogged: number;
  staff: number;
  projectsWithHours: number;
  projects: number;
}

export interface ProjectsResponse {
  period: Period;
  bounds: PeriodBounds;
  summary: ProjectsSummary;
  projects: ProjectRow[];
}

const toHours = (seconds: number) => Math.round(seconds / 3600);
const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/**
 * `usage` must already be limited to the people the viewer may see.
 * `divisionOf` maps a user id to a division name (missing = no division).
 */
export function buildProjects(
  usage: readonly ProjectUsage[],
  divisionOf: ReadonlyMap<number, string | null>,
): ProjectRow[] {
  const byProject = new Map<
    string,
    { seconds: number; billable: number; users: Set<number>; divisions: Map<string, number> }
  >();
  for (const u of usage) {
    const p = byProject.get(u.projectName) ?? {
      seconds: 0,
      billable: 0,
      users: new Set<number>(),
      divisions: new Map<string, number>(),
    };
    p.seconds += u.seconds;
    p.billable += u.billableSeconds;
    p.users.add(u.userId);
    const division = divisionOf.get(u.userId);
    if (division) p.divisions.set(division, (p.divisions.get(division) ?? 0) + u.seconds);
    byProject.set(u.projectName, p);
  }

  const total = [...byProject.values()].reduce((sum, p) => sum + p.seconds, 0);
  return [...byProject.entries()]
    .filter(([, p]) => p.seconds > 0)
    .map(([name, p]) => ({
      name,
      lead: [...p.divisions.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null,
      hours: toHours(p.seconds),
      billableHours: toHours(p.billable),
      people: p.users.size,
      share: percent(p.seconds, total),
    }))
    .sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name));
}

/** `expectedPerPerson`: the hours each person should log in the period. */
export function buildSummary(
  rows: readonly ProjectRow[],
  usage: readonly ProjectUsage[],
  staff: number,
  projects: number,
  expectedPerPerson: number,
): ProjectsSummary {
  const seconds = usage.reduce((sum, u) => sum + u.seconds, 0);
  const billable = usage.reduce((sum, u) => sum + u.billableSeconds, 0);
  return {
    hours: toHours(seconds),
    expectedHours: staff * expectedPerPerson,
    billableHours: toHours(billable),
    billablePercent: percent(billable, seconds),
    peopleLogged: new Set(usage.filter((u) => u.seconds > 0).map((u) => u.userId)).size,
    staff,
    projectsWithHours: rows.length,
    projects,
  };
}
