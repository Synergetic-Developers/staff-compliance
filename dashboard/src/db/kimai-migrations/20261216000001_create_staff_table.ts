import type { Knex } from "knex";

/**
 * Staff directory, joined to Kimai users by email (see src/db/kimai.ts and the v_timesheet_export view).
 * Column names match the staff spreadsheet exactly, so a CSV import maps 1:1.
 * utf8mb4_unicode_ci matches Kimai's collation: unique keys are case-insensitive and ignore
 * trailing spaces, but not leading ones (queries trim before joining).
 * Email must be unique: a duplicate would duplicate every timesheet row in the view.
 * Idempotent: an existing `staff` table (and its data) is left alone.
 */
export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    CREATE TABLE IF NOT EXISTS \`staff\` (
      \`SN\`                  int unsigned  NOT NULL,
      \`Staff_Number\`        varchar(30)   NOT NULL,
      \`Full Name\`           varchar(180)  NOT NULL,
      \`365 Display Name\`    varchar(180)  DEFAULT NULL,
      \`Email\`               varchar(180)  NOT NULL,
      \`Job Title\`           varchar(150)  DEFAULT NULL,
      \`Division\`            varchar(150)  DEFAULT NULL,
      \`Executing Division\`  varchar(150)  DEFAULT NULL,
      \`Department\`          varchar(150)  DEFAULT NULL,
      \`Duty Station\`        varchar(150)  DEFAULT NULL,
      \`Subsidiary\`          varchar(150)  DEFAULT NULL,
      \`Office 365 Accounts\` varchar(255)  DEFAULT NULL,
      \`TimeApprover\`        varchar(180)  DEFAULT NULL,
      \`Division Lead\`       varchar(180)  DEFAULT NULL,
      PRIMARY KEY (\`SN\`),
      UNIQUE KEY \`uq_staff_email\` (\`Email\`),
      UNIQUE KEY \`uq_staff_staff_number\` (\`Staff_Number\`),
      KEY \`idx_staff_division\` (\`Division\`),
      KEY \`idx_staff_department\` (\`Department\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

export async function down(knex: Knex): Promise<void> {
  // The directory is imported by hand, so never drop it with data in it.
  const row = await knex("staff").first("SN");
  if (row) throw new Error("Refusing to drop `staff`: it contains rows. Empty it first if you really mean it.");
  await knex.schema.dropTableIfExists("staff");
}
