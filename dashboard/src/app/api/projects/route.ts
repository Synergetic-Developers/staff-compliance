import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchKimaiStaff, fetchProjectUsage } from "@/db/kimai";
import { fetchOrgUnits } from "@/db/org";
import { requireSession } from "@/lib/auth-server";
import { resolveOrg } from "@/lib/overview";
import { periodExpectedHours } from "@/lib/period";
import { periodQueryShape, requestPeriod } from "@/lib/period-query";
import { buildProjects, buildSummary, type ProjectsResponse } from "@/lib/projects";
import { hasAnyRole } from "@/lib/roles";

const querySchema = z.object({ ...periodQueryShape, divisionId: z.string().max(150).optional() });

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

  // Same visibility rule as the overview: admin/exco see everyone, leads see their own units.
  const user = session.user;
  const seesAll = hasAnyRole(user.roles ?? user.role, ["admin", "exco"]);
  const ownDivisions = new Set(user.divisionIds);
  const ownDepartments = new Set(user.departmentIds);
  if (!seesAll && ownDivisions.size === 0 && ownDepartments.size === 0) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const org = await fetchOrgUnits();
  // A division page asks for that division's projects only.
  const { divisionId } = parsed.data;
  if (divisionId) {
    const division = org.divisions.find((d) => d.id === divisionId);
    if (!division) return NextResponse.json({ message: "Division not found" }, { status: 404 });
    if (!seesAll && !ownDivisions.has(division.id)) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }
  }
  const [people, { usage, projectCount }] = await Promise.all([
    fetchKimaiStaff(),
    fetchProjectUsage(period.from, period.to),
  ]);

  const divisionOf = new Map<number, string | null>();
  for (const person of people) {
    const { division, department } = resolveOrg(person, org);
    const visible =
      seesAll ||
      (division !== null && ownDivisions.has(division.id)) ||
      (department !== null && ownDepartments.has(department.id));
    if (visible && (!divisionId || division?.id === divisionId)) divisionOf.set(person.id, division?.name ?? null);
  }

  // Only people the viewer may see count towards any figure on the page.
  const scoped = usage.filter((u) => divisionOf.has(u.userId));
  const projects = buildProjects(scoped, divisionOf);
  const body: ProjectsResponse = {
    period,
    bounds,
    summary: buildSummary(projects, scoped, divisionOf.size, projectCount, periodExpectedHours(period)),
    projects,
  };
  return NextResponse.json(body);
}
