// Better Auth's Kysely MySQL dialect needs the promise pool, not the callback one.
import { createPool, type Pool } from "mysql2/promise";
import { getMysqlConnectionConfig } from "./config";

const globalForMysqlPool = globalThis as unknown as {
  mysqlPool?: Pool;
};

export const mysqlPool: Pool =
  globalForMysqlPool.mysqlPool ??
  createPool({
    ...getMysqlConnectionConfig(),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

if (process.env.NODE_ENV !== "production") {
  globalForMysqlPool.mysqlPool = mysqlPool;
}
