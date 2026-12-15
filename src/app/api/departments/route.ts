import { NextResponse } from "next/server";
import { db } from "@/db/knex";
import { fetchOrgUnits } from "@/db/org";
import { requireSession } from "@/lib/auth-server";

// Departments are taken from the staff table, so they are read-only here.
export async function GET() {
  const { error } = await requireSession();
  if (error) return error;

  const { divisions, departments } = await fetchOrgUnits(db);
  return NextResponse.json(
    departments.map((d) => ({
      ...d,
      divisionName: divisions.find((v) => v.id === d.divisionId)?.name ?? null,
    })),
  );
}
