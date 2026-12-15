import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/knex";
import { fetchSecondsBetween, fetchWorkloadStaff } from "@/db/kimai";
import { fetchOrgUnits } from "@/db/org";
import { requireSession } from "@/lib/auth-server";
import { resolveOrg } from "@/lib/overview";
import { periodQueryShape, requestPeriod } from "@/lib/period-query";
import { hasAnyRole } from "@/lib/roles";
import { buildWorkload, periodsEnding, type WorkloadResponse } from "@/lib/workload";

const querySchema = z.object(periodQueryShape);

export async function GET(request: Request) {
  const { session, error } = await requireSession();
  if (error) return error;

  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid query" }, { status: 400 });
  }

  const requested = requestPeriod(parsed.data);
  if (!requested) {
    return NextResponse.json({ message: "Period out of range" }, { status: 400 });
  }
  const { period, bounds } = requested;

  // Same visibility rule as the overview: admin/exco see everyone, leads see their own units.
  const user = session.user;
  const seesAll = hasAnyRole(user.roles ?? user.role, ["admin", "exco"]);
  const ownDivisions = new Set(user.divisionIds);
  const ownDepartments = new Set(user.departmentIds);
  if (!seesAll && ownDivisions.size === 0 && ownDepartments.size === 0) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const org = await fetchOrgUnits(db);
  // The selected period and the ones before it: the trend, the streaks and the "vs last" figures.
  const periods = periodsEnding(period);
  const [people, seconds] = await Promise.all([
    fetchWorkloadStaff(),
    Promise.all(periods.map((p) => fetchSecondsBetween(p.from, p.to))),
  ]);

  const visible = people
    .map((person) => ({ person, unit: resolveOrg(person, org) }))
    .filter(
      ({ unit }) =>
        seesAll ||
        (unit.division !== null && ownDivisions.has(unit.division.id)) ||
        (unit.department !== null && ownDepartments.has(unit.department.id)),
    )
    .map(({ person, unit }) => ({
      // Group by the canonical unit names, not each row's own spelling.
      person: { ...person, division: unit.division?.name ?? null, department: unit.department?.name ?? null },
      seconds: seconds.map((byUser) => byUser.get(person.id) ?? 0),
    }));

  const body: WorkloadResponse = { period, bounds, ...buildWorkload(visible, periods) };
  return NextResponse.json(body);
}
