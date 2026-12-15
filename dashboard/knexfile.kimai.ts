import type { Knex } from "knex";
import { getKimaiConnectionConfig, loadLocalEnv } from "./src/db/config";

loadLocalEnv();

// Kimai owns its own schema; these migrations only add the dashboard's objects (staff table,
// export view) and track themselves in knex_migrations_dashboard, never in Kimai's tables.
// migrate: true lets KIMAI_DB_MIGRATE_USER (CREATE / CREATE VIEW) replace the read-only user.
const sharedConfig: Knex.Config = {
  client: "mysql2",
  connection: getKimaiConnectionConfig({ migrate: true }),
  pool: {
    min: 0,
    max: 5,
  },
  migrations: {
    directory: "./src/db/kimai-migrations",
    extension: "ts",
    tableName: "knex_migrations_dashboard",
  },
  seeds: {
    directory: "./src/db/kimai-seeds",
    extension: "ts",
  },
};

const config: Record<string, Knex.Config> = {
  development: sharedConfig,
  staging: sharedConfig,
  production: sharedConfig,
};

export default config;
