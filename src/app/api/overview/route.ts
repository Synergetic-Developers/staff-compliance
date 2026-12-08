import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/knex";
import { fetchKimaiStaff, fetchWeeklySeconds } from "@/db/kimai";
import { fetchOrgUnits } from "@/db/org";
import { requireSession } from "@/lib/auth-server";
import {
  addWeeks,
  averageCompliance,
  buildStaffRow,
  departmentBreakdown,
  LOOKBACK_WEEKS,
  mondayOf,
  resolveOrg,
  weekOptions,
  type OverviewResponse,
  type OverviewScope,
} from "@/lib/overview";
import { hasAnyRole } from "@/lib/roles";

const querySchema = z.object({
  week: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  divisionId: z.string().max(36).optional(),
  departmentId: z.string().max(36).optional(),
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

  const today = new Date().toISOString().slice(0, 10);
  const weeks = weekOptions(today, LOOKBACK_WEEKS);
  const week = parsed.data.week ? mondayOf(parsed.data.week) : weeks[0];
  if (!weeks.includes(week)) {
    return NextResponse.json({ message: "Week out of range" }, { status: 400 });
  }

  const org = await fetchOrgUnits(db);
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

  const [people, weekly] = await Promise.all([
    fetchKimaiStaff(),
    fetchWeeklySeconds(week),
  ]);

  const inScope = people
    .map((person) => ({ person, unit: resolveOrg(person.teamIds, org) }))
    .filter(({ unit }) => {
      const divId = unit.division?.id ?? null;
      const depId = unit.department?.id ?? null;
      if (!canSee(divId, depId)) return false;
      if (scope.kind === "division") return divId === scope.id;
      if (scope.kind === "department") return depId === scope.id;
      return true;
    });

  const rowFor = (week: string) =>
    inScope.map(({ person, unit }) => buildStaffRow(person, weekly.get(person.id), week, unit));

  const staff = rowFor(week).sort((a, b) => a.name.localeCompare(b.name));

  const body: OverviewResponse = {
    scope,
    week,
    weeks,
    staff,
    compliance: averageCompliance(staff),
    previousCompliance: averageCompliance(rowFor(addWeeks(week, -1))),
    departments: scope.kind === "division" ? departmentBreakdown(staff) : [],
  };
  return NextResponse.json(body);
}
