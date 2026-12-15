import type { Knex } from "knex";
import { getMysqlConnectionConfig, loadLocalEnv } from "./src/db/config";

loadLocalEnv();

const connection = getMysqlConnectionConfig();

const sharedConfig: Knex.Config = {
  client: "mysql2",
  connection,
  pool: {
    min: 2,
    max: 10,
  },
  migrations: {
    directory: "./src/db/migrations",
    extension: "ts",
    tableName: "knex_migrations",
  },
  seeds: {
    directory: "./src/db/seeds",
    extension: "ts",
  },
};

const config: Record<string, Knex.Config> = {
  development: sharedConfig,
  staging: sharedConfig,
  production: sharedConfig,
};

export default config;
