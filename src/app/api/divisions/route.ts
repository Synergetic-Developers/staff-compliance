import { NextResponse } from "next/server";
import { db } from "@/db/knex";
import { fetchOrgUnits } from "@/db/org";
import { requireSession } from "@/lib/auth-server";

// Divisions are derived from Kimai teams, so they are read-only here.
export async function GET() {
  const { error } = await requireSession();
  if (error) return error;

  const { divisions } = await fetchOrgUnits(db);
  return NextResponse.json(divisions);
}
