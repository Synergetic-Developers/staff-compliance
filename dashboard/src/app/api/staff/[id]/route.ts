import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/knex";
import { fetchDailySeconds, fetchKimaiStaff, fetchProjectUsage, fetchSecondsBetween } from "@/db/kimai";
import { fetchOrgUnits } from "@/db/org";
import { requireSession } from "@/lib/auth-server";
import { buildTrend, periodCompliance } from "@/lib/dashboard";
import { resolveOrg, toPercent } from "@/lib/overview";
import { periodExpectedHours, shiftPeriod } from "@/lib/period";
import { periodQueryShape, requestPeriod } from "@/lib/period-query";
import { hasAnyRole } from "@/lib/roles";
import { buildStaffProjects, toHours, type StaffDetailResponse } from "@/lib/staff-detail";
import { periodsEnding } from "@/lib/workload";

const querySchema = z.object(periodQueryShape);
const idSchema = z.coerce.number().int().positive();

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireSession();
  if (error) return error;

  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  const id = idSchema.safeParse((await params).id);
  if (!parsed.success || !id.success) {
    return NextResponse.json({ message: "Invalid query" }, { status: 400 });
  }

  const requested = requestPeriod(parsed.data);
  if (!requested) {
    return NextResponse.json({ message: "Period out of range" }, { status: 400 });
  }
  const { period, bounds } = requested;
  const previous = shiftPeriod(period, -1);
  const expectedHours = periodExpectedHours(period);
  const trendFrom = periodsEnding(period)[0].from; // the trend steps by the selected mode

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

  const visible = people
    .map((person) => ({ person, unit: resolveOrg(person, org) }))
    .filter(
      ({ unit }) =>
        seesAll ||
        (unit.division !== null && ownDivisions.has(unit.division.id)) ||
        (unit.department !== null && ownDepartments.has(unit.department.id)),
    );
  const target = visible.find(({ person }) => person.id === id.data);
  // Someone outside the viewer's units reads as not found, so the page doesn't confirm they exist.
  if (!target) {
    return NextResponse.json({ message: "Staff member not found" }, { status: 404 });
  }
  const { person, unit } = target;
  const scoped = visible.map((v) => v.person);

  const mine = usage.filter((u) => u.userId === person.id);
  const logged = seconds.get(person.id) ?? 0;
  const billable = mine.reduce((sum, u) => sum + Math.min(u.billableSeconds, u.seconds), 0);

  const body: StaffDetailResponse = {
    period,
    bounds,
    person: {
      id: person.id,
      name: person.name,
      title: person.title,
      divisionName: unit.division?.name ?? null,
      departmentName: unit.department?.name ?? null,
    },
    hours: toHours(logged),
    expectedHours,
    compliance: toPercent(logged, expectedHours),
    previousCompliance: toPercent(previousSeconds.get(person.id) ?? 0, periodExpectedHours(previous)),
    billableHours: toHours(billable),
    billablePercent: logged > 0 ? Math.round((billable / logged) * 100) : 0,
    trend: buildTrend(
      period,
      (p) => periodCompliance([person], daily, p),
      (p) => periodCompliance(scoped, daily, p),
    ),
    projects: buildStaffProjects(mine),
  };
  return NextResponse.json(body);
}
