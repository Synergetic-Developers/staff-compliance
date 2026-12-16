import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchDailySeconds, fetchKimaiStaff, fetchSecondsBetween, fetchWeeklySeconds } from "@/db/kimai";
import { fetchOrgUnits } from "@/db/org";
import { requireSession } from "@/lib/auth-server";
import { buildTrend, periodCompliance } from "@/lib/dashboard";
import {
  averageCompliance,
  buildStaffRow,
  departmentBreakdown,
  mondayOf,
  resolveOrg,
  type OverviewResponse,
  type OverviewScope,
} from "@/lib/overview";
import { periodExpectedHours, shiftPeriod } from "@/lib/period";
import { periodQueryShape, requestPeriod } from "@/lib/period-query";
import { hasAnyRole } from "@/lib/roles";
import { periodsEnding } from "@/lib/workload";

const querySchema = z.object({
  ...periodQueryShape,
  divisionId: z.string().max(150).optional(),
  departmentId: z.string().max(150).optional(),
});

export async function GET(request: Request) {
  const { session, error } = await requireSession();
  if (error) return error;

  const parsed = querySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid query" }, { status: 400 });
  }
  const { divisionId, departmentId } = parsed.data;
  if (divisionId && departmentId) {
    return NextResponse.json(
      { message: "Pass divisionId or departmentId, not both" },
      { status: 400 },
    );
  }

  const requested = requestPeriod(parsed.data);
  if (!requested) {
    return NextResponse.json({ message: "Period out of range" }, { status: 400 });
  }
  const { period, bounds } = requested;
  const previous = shiftPeriod(period, -1);
  const expectedHours = periodExpectedHours(period);
  const previousExpectedHours = periodExpectedHours(previous);
  const week = mondayOf(period.to);

  const org = await fetchOrgUnits();
  const { divisions, departments } = org;

  // Who may see what: admin/exco see everyone; leads see their own units.
  const user = session.user;
  const seesAll = hasAnyRole(user.roles ?? user.role, ["admin", "exco"]);
  const ownDivisions = new Set(user.divisionIds);
  const ownDepartments = new Set(user.departmentIds);
  const canSee = (divisionOf: string | null, departmentOf: string | null) =>
    seesAll ||
    (divisionOf !== null && ownDivisions.has(divisionOf)) ||
    (departmentOf !== null && ownDepartments.has(departmentOf));

  let scope: OverviewScope = { kind: "all" };
  if (divisionId) {
    const division = divisions.find((d) => d.id === divisionId);
    if (!division) return NextResponse.json({ message: "Division not found" }, { status: 404 });
    if (!canSee(division.id, null)) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }
    scope = { kind: "division", id: division.id, name: division.name };
  } else if (departmentId) {
    const department = departments.find((d) => d.id === departmentId);
    if (!department) return NextResponse.json({ message: "Department not found" }, { status: 404 });
    if (!canSee(department.divisionId ?? null, department.id)) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }
    const parent = divisions.find((d) => d.id === department.divisionId);
    scope = {
      kind: "department",
      id: department.id,
      name: department.name,
      divisionId: parent?.id ?? null,
      divisionName: parent?.name ?? null,
    };
  } else if (!seesAll && ownDivisions.size === 0 && ownDepartments.size === 0) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  // The weeks-in-a-row column only exists for a week, so the heavy 52-week query is skipped otherwise.
  // The trend sparkline only shows on a division or department page.
  const wantsTrend = scope.kind !== "all";
  const [people, seconds, previousSeconds, weekly, daily] = await Promise.all([
    fetchKimaiStaff(),
    fetchSecondsBetween(period.from, period.to),
    fetchSecondsBetween(previous.from, previous.to),
    period.mode === "week" ? fetchWeeklySeconds(week) : new Map<number, Map<string, number>>(),
    wantsTrend ? fetchDailySeconds(periodsEnding(period)[0].from, period.to) : new Map<number, Map<string, number>>(),
  ]);

  const inScope = people
    .map((person) => ({ person, unit: resolveOrg(person, org) }))
    .filter(({ unit }) => {
      const divId = unit.division?.id ?? null;
      const depId = unit.department?.id ?? null;
      if (!canSee(divId, depId)) return false;
      if (scope.kind === "division") return divId === scope.id;
      if (scope.kind === "department") return depId === scope.id;
      return true;
    });

  const staff = inScope
    .map(({ person, unit }) =>
      buildStaffRow(person, weekly.get(person.id), week, unit, {
        seconds: seconds.get(person.id) ?? 0,
        expectedHours,
      }),
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  const previousStaff = inScope.map(({ person, unit }) =>
    buildStaffRow(person, undefined, week, unit, {
      seconds: previousSeconds.get(person.id) ?? 0,
      expectedHours: previousExpectedHours,
    }),
  );

  const body: OverviewResponse = {
    scope,
    period,
    bounds,
    staff,
    compliance: averageCompliance(staff),
    previousCompliance: averageCompliance(previousStaff),
    departments: scope.kind === "division" ? departmentBreakdown(staff) : [],
    trend: wantsTrend
      ? buildTrend(period, (p) => periodCompliance(inScope.map(({ person }) => person), daily, p), () => null)
      : [],
  };
  return NextResponse.json(body);
}
