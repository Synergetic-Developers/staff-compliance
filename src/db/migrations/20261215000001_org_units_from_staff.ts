import type { Knex } from "knex";
import { kimaiTable } from "../config";

/**
 * Org units (divisions/departments) now come from the staff table, and a unit's id is its
 * name. `user_roles` and `staff_profiles` still hold Kimai team ids in divisionId/departmentId,
 * so they are re-pointed here by name, and the columns are widened to hold a name.
 *
 * A scoped role grant whose unit has no match in the staff table is deleted (it would
 * otherwise become an unscoped lead); a profile's home unit is just cleared.
 * Requires SELECT on the Kimai database (see KIMAI_DB_NAME), which holds `staff` and the teams.
 */

const normalize = (name: string) =>
  name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const TABLES = ["user_roles", "staff_profiles"] as const;
const COLUMNS = [
  { column: "divisionId", staffColumn: "Division" },
  { column: "departmentId", staffColumn: "Department" },
] as const;

export async function up(knex: Knex): Promise<void> {
  const teams = await knex(kimaiTable("kimai2_teams", "t")).select<{ id: number; name: string }[]>("t.id", "t.name");

  // Plan every change before touching anything.
  const plan = [];
  for (const { column, staffColumn } of COLUMNS) {
    const rows = await knex(kimaiTable("staff", "s"))
      .distinct<{ name: string }[]>(knex.raw("trim(s.??) as name", [staffColumn]))
      .whereRaw("nullif(trim(s.??), '') is not null", [staffColumn]);
    const unitByKey = new Map(rows.map((r) => [normalize(r.name), r.name]));
    const moves = teams.map((t) => ({ from: String(t.id), to: unitByKey.get(normalize(t.name)) ?? null }));
    plan.push({ column, moves });
  }

  for (const table of TABLES) {
    for (const { column } of COLUMNS) {
      await knex.raw("alter table ?? modify ?? varchar(150) null", [table, column]);
    }
  }

  for (const { column, moves } of plan) {
    for (const { from, to } of moves) {
      if (to) {
        await knex("user_roles").where(column, from).update({ [column]: to });
        await knex("staff_profiles").where(column, from).update({ [column]: to });
      } else {
        await knex("user_roles").where(column, from).delete();
        await knex("staff_profiles").where(column, from).update({ [column]: null });
      }
    }
  }
}

export async function down(): Promise<void> {
  throw new Error("Irreversible: unit ids are now names. Restore from a backup to roll back.");
}
