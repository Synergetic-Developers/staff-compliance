import fs from "node:fs";
import path from "node:path";
import type { Knex } from "knex";

// Shared with kimai-db init, so compose and this migration create the same view.
const VIEW_SQL = path.resolve(process.cwd(), "src/db/sql/v_timesheet_export.sql");

/**
 * Timesheet export view: Kimai's timesheet with staff details from `staff`.
 * Kimai users are matched to staff by email (case-insensitive); a user with no staff row is kept
 * (staff columns NULL, Name / Staff number fall back to Kimai's). The first 23 columns keep their
 * original names and order; staff columns are appended.
 *
 * Depends on Kimai's own tables, so Kimai must have completed its first boot (its schema is created
 * by Kimai, not by us). The view is owned by the migrating user (SQL SECURITY DEFINER), so that
 * user needs SELECT on the Kimai tables and `staff`, plus CREATE VIEW.
 */
const KIMAI_TABLES = [
  "kimai2_timesheet",
  "kimai2_users",
  "kimai2_activities",
  "kimai2_projects",
  "kimai2_customers",
  "kimai2_tags",
  "kimai2_timesheet_tags",
];

export async function up(knex: Knex): Promise<void> {
  const missing: string[] = [];
  for (const table of KIMAI_TABLES) {
    if (!(await knex.schema.hasTable(table))) missing.push(table);
  }
  if (missing.length) {
    throw new Error(
      `Kimai tables missing (${missing.join(", ")}). Start Kimai and let it finish its first boot ` +
        "(it creates its schema), then re-run `bun run migrate:kimai:latest`.",
    );
  }

  await knex.raw(fs.readFileSync(VIEW_SQL, "utf8"));
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw("DROP VIEW IF EXISTS `v_timesheet_export`");
}
