import type { Knex } from "knex";
import { kimaiDb } from "./kimai-knex";
import { deriveOrgUnits, type OrgUnits, type StaffUnitRow } from "../lib/overview";

// Org units change rarely, but the session callback needs them on every request.
const TTL_MS = 60_000;
let cache: { at: number; value: OrgUnits } | null = null;

/**
 * Divisions and departments, taken from the distinct values in the staff table
 * (see src/db/sql/org_units.sql, run against the Kimai DB). Ids are the unit names.
 * `staff` lives in the Kimai database, so `conn` must be a Kimai connection (default: `kimaiDb`),
 * never the app DB.
 */
export async function fetchOrgUnits(conn: Knex = kimaiDb): Promise<OrgUnits> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.value;

  // Distinct (division, department) pairs; the count only decides which division a department sits under.
  const rows = await conn("staff as s")
    .select<{ division: string | null; department: string | null; staff: string | number }[]>(
      conn.raw("nullif(trim(s.Division), '') as division"),
      conn.raw("nullif(trim(s.Department), '') as department"),
      conn.raw("count(*) as staff"),
    )
    .groupByRaw("division, department");

  const value = deriveOrgUnits(rows.map((r): StaffUnitRow => ({ ...r, staff: Number(r.staff) })));
  cache = { at: Date.now(), value };
  return value;
}
