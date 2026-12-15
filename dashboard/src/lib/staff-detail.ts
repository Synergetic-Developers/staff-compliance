// Pure aggregation for the staff detail page. No DB or framework imports so it is
// unit-testable and the response types are shared by the API route and the client.

import type { TrendPoint } from "./dashboard";
import type { Period, PeriodBounds } from "./period";
import type { ProjectUsage } from "./projects";

export interface StaffProject {
  name: string;
  hours: number;
  billableHours: number;
  nonBillableHours: number;
  /** Percent of the person's hours in the period, one decimal. */
  share: number;
}

export interface StaffDetailResponse {
  period: Period;
  bounds: PeriodBounds;
  person: {
    id: number;
    name: string;
    title: string | null;
    divisionName: string | null;
    departmentName: string | null;
  };
  hours: number;
  expectedHours: number;
  compliance: number;
  previousCompliance: number;
  billableHours: number;
  /** Whole percent of the hours logged. */
  billablePercent: number;
  /** thisYear = the person, lastYear = the organisation (everyone the viewer may see). */
  trend: TrendPoint[];
  projects: StaffProject[];
}

/** Hours to one decimal, as the design shows "3.5 hrs". */
export const toHours = (seconds: number) => Math.round(seconds / 360) / 10;

/** One person's projects in the period, most hours first. `usage` must already be limited to that person. */
export function buildStaffProjects(usage: readonly ProjectUsage[]): StaffProject[] {
  const total = usage.reduce((sum, u) => sum + u.seconds, 0);
  return usage
    .filter((u) => u.seconds > 0)
    .map((u) => {
      const billable = Math.min(u.billableSeconds, u.seconds);
      return {
        name: u.projectName,
        hours: toHours(u.seconds),
        billableHours: toHours(billable),
        nonBillableHours: toHours(u.seconds - billable),
        share: Math.round((u.seconds / total) * 1000) / 10,
      };
    })
    .sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name));
}
