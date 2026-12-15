import type { Knex } from "knex";
import { createKimaiKnex } from "../kimai-knex";

/**
 * Org units (divisions/departments) now come from Kimai teams, so the app's own
 * `divisions` and `departments` tables are dropped. `user_roles` and
 * `staff_profiles` keep their divisionId/departmentId columns, which now hold
 * Kimai team ids.
 *
 * Existing rows are re-pointed by unit name. A scoped role grant whose unit has
 * no Kimai team is deleted (it would be an unscoped lead); a profile's home unit
 * is just cleared. Reads the Kimai teams over a separate connection (KIMAI_DB_*, SELECT only); skipped when no
 * role grant or profile references a unit, so a fresh install needs no Kimai.
 */

const normalize = (name: string) =>
  name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// App unit names that differ from the Kimai team name (normalised on both sides).
const ALIASES: Record<string, string> = {
  civil: "civil and infrastructure",
  tlm: "transition lifecycle management",
  finance: "accounts",
};

export async function up(knex: Knex): Promise<void> {
  const inUse = await Promise.all(
    ["user_roles", "staff_profiles"].map((table) =>
      knex(table).whereNotNull("divisionId").orWhereNotNull("departmentId").first("id"),
    ),
  );
  let teams: { id: number; name: string }[] = [];
  if (inUse.some(Boolean)) {
    const kimai = createKimaiKnex();
    try {
      teams = await kimai("kimai2_teams").select("id", "name");
    } finally {
      await kimai.destroy();
    }
  }
  const teamIdByName = new Map(teams.map((t) => [normalize(t.name), String(t.id)]));

  const mapUnits = async (table: "divisions" | "departments") => {
    const rows = await knex(table).select<{ id: string; name: string }[]>("id", "name");
    return new Map(
      rows.map((r) => {
        const key = normalize(r.name);
        return [r.id, teamIdByName.get(ALIASES[key] ?? key) ?? null] as const;
      }),
    );
  };
  const columns = [
    { column: "divisionId", ids: await mapUnits("divisions") },
    { column: "departmentId", ids: await mapUnits("departments") },
  ];

  // Drop the foreign keys first so the columns can hold Kimai ids.
  for (const table of ["user_roles", "staff_profiles"]) {
    await knex.schema.alterTable(table, (t) => {
      t.dropForeign("divisionId");
      t.dropForeign("departmentId");
    });
  }

  for (const { column, ids } of columns) {
    for (const [oldId, newId] of ids) {
      if (newId) {
        await knex("user_roles").where(column, oldId).update({ [column]: newId });
        await knex("staff_profiles").where(column, oldId).update({ [column]: newId });
      } else {
        await knex("user_roles").where(column, oldId).delete();
        await knex("staff_profiles").where(column, oldId).update({ [column]: null });
      }
    }
  }

  await knex.schema.dropTable("departments");
  await knex.schema.dropTable("divisions");
}

export async function down(): Promise<void> {
  throw new Error(
    "Irreversible: divisions and departments now live in Kimai teams. Restore from a backup to roll back.",
  );
}
