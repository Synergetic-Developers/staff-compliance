import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/knex";
import { fetchKimaiStaff, fetchProjectSeries, fetchProjectUsage } from "@/db/kimai";
import { fetchOrgUnits } from "@/db/org";
import { requireSession } from "@/lib/auth-server";
import { resolveOrg } from "@/lib/overview";
import { lastFullWeek, shiftPeriod } from "@/lib/period";
import { periodQueryShape, requestPeriod } from "@/lib/period-query";
import {
  buildByDay,
  buildByWeek,
  buildDetailSummary,
  buildPeople,
  decodeProjectName,
  seriesRange,
  type ProjectDetailResponse,
  type ProjectPersonInfo,
} from "@/lib/project-detail";
import { hasAnyRole } from "@/lib/roles";

const querySchema = z.object(periodQueryShape);

export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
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
  const trendWeek = lastFullWeek(period, bounds);

  // Same visibility rule as the overview: admin/exco see everyone, leads see their own units.
  const user = session.user;
  const seesAll = hasAnyRole(user.roles ?? user.role, ["admin", "exco"]);
  const ownDivisions = new Set(user.divisionIds);
  const ownDepartments = new Set(user.departmentIds);
  if (!seesAll && ownDivisions.size === 0 && ownDepartments.size === 0) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const name = decodeProjectName((await params).name);

  const range = seriesRange(period, previous, trendWeek);
  const org = await fetchOrgUnits(db);
  const [people, series, { usage }] = await Promise.all([
    fetchKimaiStaff(),
    fetchProjectSeries(name, range.from, range.to),
    fetchProjectUsage(period.from, period.to),
  ]);
  if (!series.exists) {
    return NextResponse.json({ message: "Project not found" }, { status: 404 });
  }

  const info = new Map<number, ProjectPersonInfo>();
  for (const person of people) {
    const { division, department } = resolveOrg(person.teamIds, org);
    const visible =
      seesAll ||
      (division !== null && ownDivisions.has(division.id)) ||
      (department !== null && ownDepartments.has(department.id));
    if (visible) {
      info.set(person.id, {
        name: person.name,
        title: person.title,
        departmentId: department?.id ?? null,
        departmentName: department?.name ?? null,
      });
    }
  }

  // Only people the viewer may see count towards any figure on the page.
  const rows = series.rows.filter((r) => info.has(r.userId));
  const totalSeconds = usage.filter((u) => info.has(u.userId)).reduce((sum, u) => sum + u.seconds, 0);

  const body: ProjectDetailResponse = {
    period,
    bounds,
    name,
    summary: buildDetailSummary(rows, period, previous, info.size, totalSeconds),
    byDay: buildByDay(rows, period),
    byWeek: buildByWeek(rows, trendWeek),
    people: buildPeople(
      rows.filter((r) => r.date >= period.from && r.date <= period.to),
      info,
    ),
  };
  return NextResponse.json(body);
}
