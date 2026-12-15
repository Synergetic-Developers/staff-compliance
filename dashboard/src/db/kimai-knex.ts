import knex, { type Knex } from "knex";
import { getKimaiConnectionConfig } from "./config";

const globalForKnex = globalThis as unknown as {
  kimaiKnexInstance?: Knex;
};

/** A fresh Kimai connection, for migrations that must `destroy()` it when done. */
export const createKimaiKnex = (): Knex =>
  knex({
    client: "mysql2",
    connection: getKimaiConnectionConfig(),
    pool: {
      min: 0,
      max: 10,
    },
  });

/** Read-only connection to Kimai's own MySQL server. Never write through it. */
export const kimaiDb: Knex = globalForKnex.kimaiKnexInstance ?? createKimaiKnex();

if (process.env.NODE_ENV !== "production") {
  globalForKnex.kimaiKnexInstance = kimaiDb;
}
