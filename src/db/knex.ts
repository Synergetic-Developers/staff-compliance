import knex, { type Knex } from "knex";
import { getMysqlConnectionConfig } from "./config";

const globalForKnex = globalThis as unknown as {
  knexInstance?: Knex;
};

export const db: Knex =
  globalForKnex.knexInstance ??
  knex({
    client: "mysql2",
    connection: getMysqlConnectionConfig(),
    pool: {
      min: 2,
      max: 10,
    },
  });

if (process.env.NODE_ENV !== "production") {
  globalForKnex.knexInstance = db;
}
