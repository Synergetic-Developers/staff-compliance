import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/knex";
import {
  fetchDailySeconds,
  fetchKimaiStaff,
  fetchProjectUsage,
  fetchSecondsBetween,
} from "@/db/kimai";
import { fetchOrgUnits } from "@/db/org";
import { requireSession } from "@/lib/auth-server";
import { buildTrend, meanCompliance, periodCompliance, type DashboardResponse } from "@/lib/dashboard";
import {
  buildStaffRow,
  COMPLIANT_PERCENT,
  departmentBreakdown,
  divisionBreakdown,
  mondayOf,
  resolveOrg,
} from "@/lib/overview";
import { periodExpectedHours, shiftPeriod, yearEarlier } from "@/lib/period";
import { periodQueryShape, requestPeriod } from "@/lib/period-query";
import { buildProjects } from "@/lib/projects";
import { hasAnyRole } from "@/lib/roles";
import { periodsEnding } from "@/lib/workload";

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
  // The trend steps by the selected mode (day, week or month); the oldest point's year-earlier twin bounds the query.
  const trendFrom = yearEarlier(periodsEnding(period)[0]).from;

  // Same visibility rule as the overview: admin/exco see everyone, leads see their own units.
  const user = session.user;
  const seesAll = hasAnyRole(user.roles ?? user.role, ["admin", "exco"]);
  const ownDivisions = new Set(user.divisionIds);
  const ownDepartments = new Set(user.departmentIds);
  if (!seesAll && ownDivisions.size === 0 && ownDepartments.size === 0) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const org = await fetchOrgUnits(db);
  const [people, daily, seconds, previousSeconds, { usage }] = await Promise.all([
    fetchKimaiStaff(),
    fetchDailySeconds(trendFrom, period.to),
    fetchSecondsBetween(period.from, period.to),
    fetchSecondsBetween(previous.from, previous.to),
    fetchProjectUsage(period.from, period.to),
  ]);

  // Only people the viewer may see count towards any figure on the page.
  const visible = people
    .map((person) => ({ person, unit: resolveOrg(person, org) }))
    .filter(
      ({ unit }) =>
        seesAll ||
        (unit.division !== null && ownDivisions.has(unit.division.id)) ||
        (unit.department !== null && ownDepartments.has(unit.department.id)),
    );
  const scoped = visible.map(({ person }) => person);

  const rows = visible.map(({ person, unit }) =>
    buildStaffRow(person, undefined, mondayOf(period.to), unit, {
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
    trend: buildTrend(
      period,
      (p) => periodCompliance(scoped, daily, p),
      (p) => periodCompliance(scoped, daily, yearEarlier(p)),
    ),
    divisions,
    departments: departmentBreakdown(rows),
    projects,
  };
  return NextResponse.json(body);
}
