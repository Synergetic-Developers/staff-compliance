import type { Knex } from "knex";
import { createKimaiKnex } from "../kimai-knex";

/**
 * Org units (divisions/departments) now come from the staff table, and a unit's id is its
 * name. `user_roles` and `staff_profiles` still hold Kimai team ids in divisionId/departmentId,
 * so they are re-pointed here by name, and the columns are widened to hold a name.
 *
 * A scoped role grant whose unit has no match in the staff table is deleted (it would
 * otherwise become an unscoped lead); a profile's home unit is just cleared.
 * Reads the Kimai teams and `staff` over a separate connection (KIMAI_DB_*, SELECT only); skipped
 * when no role grant or profile references a unit, so a fresh install needs no Kimai or staff data.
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
  const inUse = await Promise.all(
    TABLES.map((table) =>
      knex(table).whereNotNull("divisionId").orWhereNotNull("departmentId").first("id"),
    ),
  );

  // Plan every change before touching anything.
  const plan: { column: string; moves: { from: string; to: string | null }[] }[] = [];
  if (inUse.some(Boolean)) {
    const kimai = createKimaiKnex();
    try {
      const teams = await kimai("kimai2_teams").select<{ id: number; name: string }[]>("id", "name");
      for (const { column, staffColumn } of COLUMNS) {
        const rows = await kimai("staff as s")
          .distinct<{ name: string }[]>(kimai.raw("trim(s.??) as name", [staffColumn]))
          .whereRaw("nullif(trim(s.??), '') is not null", [staffColumn]);
        const unitByKey = new Map(rows.map((r) => [normalize(r.name), r.name]));
        const moves = teams.map((t) => ({ from: String(t.id), to: unitByKey.get(normalize(t.name)) ?? null }));
        plan.push({ column, moves });
      }
    } finally {
      await kimai.destroy();
    }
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
