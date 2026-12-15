import { NextResponse } from "next/server";
import { fetchOrgUnits } from "@/db/org";
import { requireSession } from "@/lib/auth-server";

// Divisions are taken from the staff table, so they are read-only here.
export async function GET() {
  const { error } = await requireSession();
  if (error) return error;

  const { divisions } = await fetchOrgUnits();
  return NextResponse.json(divisions);
}
