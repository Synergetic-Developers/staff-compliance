import type { Knex } from "knex";
import { kimaiTable } from "./config";
import { deriveOrgUnits, type OrgUnits } from "../lib/overview";

// Org units change rarely, but the session callback needs them on every request.
const TTL_MS = 60_000;
let cache: { at: number; value: OrgUnits } | null = null;

/**
 * Divisions and departments, derived from Kimai teams (ids are Kimai team ids).
 * Takes the connection so seeds and migrations can pass their own knex instance.
 */
export async function fetchOrgUnits(conn: Knex): Promise<OrgUnits> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.value;

  const [teams, memberships] = await Promise.all([
    conn(kimaiTable("kimai2_teams", "t")).select<{ id: number; name: string }[]>("t.id", "t.name"),
    conn(kimaiTable("kimai2_users_teams", "ut"))
      .join(kimaiTable("kimai2_users", "u"), "u.id", "ut.user_id")
      .where("u.enabled", 1)
      .select<{ userId: number; teamId: number }[]>("ut.user_id as userId", "ut.team_id as teamId"),
  ]);

  const value = deriveOrgUnits(teams, memberships);
  cache = { at: Date.now(), value };
  return value;
}
