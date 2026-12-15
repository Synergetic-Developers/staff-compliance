import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/knex";
import { fetchKimaiStaff, searchProjectNames } from "@/db/kimai";
import { fetchOrgUnits } from "@/db/org";
import { requireSession } from "@/lib/auth-server";
import { resolveOrg } from "@/lib/overview";
import { hasAnyRole } from "@/lib/roles";
import { MIN_QUERY, searchDirectory } from "@/lib/search";

const querySchema = z.object({ q: z.string().trim().min(MIN_QUERY).max(80) });

export async function GET(request: Request) {
  const { session, error } = await requireSession();
  if (error) return error;

  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid query" }, { status: 400 });
  }

  // Same visibility rule as the overview: admin/exco see everyone, leads see their own units.
  const user = session.user;
  const seesAll = hasAnyRole(user.roles ?? user.role, ["admin", "exco"]);
  const ownDivisions = new Set(user.divisionIds);
  const ownDepartments = new Set(user.departmentIds);
  if (!seesAll && ownDivisions.size === 0 && ownDepartments.size === 0) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const org = await fetchOrgUnits(db);
  const people = await fetchKimaiStaff();
  const visible = people
    .map((person) => ({ person, ...resolveOrg(person, org) }))
    .filter(
      ({ division, department }) =>
        seesAll ||
        (division !== null && ownDivisions.has(division.id)) ||
        (department !== null && ownDepartments.has(department.id)),
    );

  const projectNames = await searchProjectNames(parsed.data.q, seesAll ? null : visible.map((v) => v.person.id));
  return NextResponse.json(searchDirectory(parsed.data.q, visible, projectNames));
}
