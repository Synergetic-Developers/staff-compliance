import type { Knex } from "knex";

const TRIGGERS = ["insert", "update", "delete"] as const;
const triggerName = (event: (typeof TRIGGERS)[number]) => `trg_timesheet_change_${event}`;

/**
 * One-row counter that goes up on every insert, update or delete of a Kimai timesheet entry.
 * The realtime poller reads it (src/db/kimai.ts) instead of scanning kimai2_timesheet, so the
 * check costs the same however much history Kimai holds.
 *
 * Triggers survive Kimai upgrades unless Kimai drops and recreates kimai2_timesheet. The migrating
 * user needs the TRIGGER privilege on the Kimai schema (it owns it). Each trigger is one UPDATE on
 * a single row, so if `timesheet_change` is ever dropped without the triggers, Kimai's writes to
 * the timesheet fail: drop them together (this migration's `down` does).
 * The dashboard's read-only user already has SELECT on the whole Kimai schema, so it can read it.
 */
export async function up(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasTable("kimai2_timesheet"))) {
    throw new Error(
      "Kimai table kimai2_timesheet is missing. Start Kimai and let it finish its first boot " +
        "(it creates its schema), then re-run `bun run migrate:kimai:latest`.",
    );
  }

  await knex.raw(`
    CREATE TABLE IF NOT EXISTS \`timesheet_change\` (
      \`id\`      tinyint unsigned NOT NULL,
      \`version\` bigint unsigned  NOT NULL DEFAULT 0,
      PRIMARY KEY (\`id\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  await knex.raw("INSERT IGNORE INTO `timesheet_change` (`id`, `version`) VALUES (1, 0)");

  // One statement per call: the connection does not allow multiple statements.
  try {
    for (const event of TRIGGERS) {
      await knex.raw(`DROP TRIGGER IF EXISTS \`${triggerName(event)}\``);
      await knex.raw(`
        CREATE TRIGGER \`${triggerName(event)}\` AFTER ${event.toUpperCase()} ON \`kimai2_timesheet\`
        FOR EACH ROW UPDATE \`timesheet_change\` SET \`version\` = \`version\` + 1 WHERE \`id\` = 1
      `);
    }
  } catch (err) {
    // 1419: binlog is on and the user is not SUPER. docker-compose.yml sets the flag for kimai-db.
    if ((err as { errno?: number }).errno === 1419) {
      throw new Error(
        "MySQL refused to create the triggers (binary logging is on and the user lacks SUPER). " +
          "Start kimai-db with --log-bin-trust-function-creators=1, then re-run `bun run migrate:kimai:latest`.",
        { cause: err },
      );
    }
    throw err;
  }
}

export async function down(knex: Knex): Promise<void> {
  // Triggers first: they write to the table.
  for (const event of TRIGGERS) {
    await knex.raw(`DROP TRIGGER IF EXISTS \`${triggerName(event)}\``);
  }
  await knex.raw("DROP TABLE IF EXISTS `timesheet_change`");
}
