import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/knex";
import {
  fetchKimaiStaff,
  fetchProjectUsage,
  fetchSecondsBetween,
  fetchWeeklySeconds,
} from "@/db/kimai";
import { fetchOrgUnits } from "@/db/org";
import { requireSession } from "@/lib/auth-server";
import {
  buildTrend,
  meanCompliance,
  TREND_HISTORY_WEEKS,
  type DashboardResponse,
} from "@/lib/dashboard";
import {
  buildStaffRow,
  COMPLIANT_PERCENT,
  departmentBreakdown,
  divisionBreakdown,
  mondayOf,
  resolveOrg,
} from "@/lib/overview";
import { lastFullWeek, periodExpectedHours, shiftPeriod } from "@/lib/period";
import { periodQueryShape, requestPeriod } from "@/lib/period-query";
import { buildProjects } from "@/lib/projects";
import { hasAnyRole } from "@/lib/roles";

const TOP_PROJECTS = 10;

const querySchema = z.object(periodQueryShape);

export async function GET(request: Request) {
  const { session, error } = await requireSession();
  if (error) return error;

  const parsed = querySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid query" }, { status: 400 });
  }

  const requested = requestPeriod(parsed.data);
  if (!requested) {
    return NextResponse.json({ message: "Period out of range" }, { status: 400 });
  }
  const { period, bounds } = requested;
  const previous = shiftPeriod(period, -1);
  const expectedHours = periodExpectedHours(period);
  // The weekly trend ends at the last full week, so a day or month still in progress isn't drawn half-empty.
  const trendWeek = lastFullWeek(period, bounds);

  // Same visibility rule as the overview: admin/exco see everyone, leads see their own units.
  const user = session.user;
  const seesAll = hasAnyRole(user.roles ?? user.role, ["admin", "exco"]);
  const ownDivisions = new Set(user.divisionIds);
  const ownDepartments = new Set(user.departmentIds);
  if (!seesAll && ownDivisions.size === 0 && ownDepartments.size === 0) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const org = await fetchOrgUnits(db);
  const [people, weekly, seconds, previousSeconds, { usage }] = await Promise.all([
    fetchKimaiStaff(),
    fetchWeeklySeconds(trendWeek, TREND_HISTORY_WEEKS),
    fetchSecondsBetween(period.from, period.to),
    fetchSecondsBetween(previous.from, previous.to),
    fetchProjectUsage(period.from, period.to),
  ]);

  // Only people the viewer may see count towards any figure on the page.
  const visible = people
    .map((person) => ({ person, unit: resolveOrg(person.teamIds, org) }))
    .filter(
      ({ unit }) =>
        seesAll ||
        (unit.division !== null && ownDivisions.has(unit.division.id)) ||
        (unit.department !== null && ownDepartments.has(unit.department.id)),
    );
  const scoped = visible.map(({ person }) => person);

  const rows = visible.map(({ person, unit }) =>
    buildStaffRow(person, weekly.get(person.id), mondayOf(period.to), unit, {
      seconds: seconds.get(person.id) ?? 0,
      expectedHours,
    }),
  );
  const divisions = divisionBreakdown(rows);

  const divisionOf = new Map(visible.map(({ person, unit }) => [person.id, unit.division?.name ?? null]));
  const projects = buildProjects(
    usage.filter((u) => divisionOf.has(u.userId)),
    divisionOf,
  ).slice(0, TOP_PROJECTS);

  const body: DashboardResponse = {
    period,
    bounds,
    staff: scoped.length,
    divisionCount: divisions.length,
    hours: Math.round(rows.reduce((sum, r) => sum + r.hours, 0)),
    expectedHours: scoped.length * expectedHours,
    divisionsBelow: divisions.filter((d) => d.compliance < COMPLIANT_PERCENT).length,
    compliance: meanCompliance(scoped, (id) => seconds.get(id) ?? 0, period.to, expectedHours),
    previousCompliance: meanCompliance(
      scoped,
      (id) => previousSeconds.get(id) ?? 0,
      previous.to,
      periodExpectedHours(previous),
    ),
    trend: buildTrend(scoped, weekly, trendWeek),
    divisions,
    departments: departmentBreakdown(rows),
    projects,
  };
  return NextResponse.json(body);
}
