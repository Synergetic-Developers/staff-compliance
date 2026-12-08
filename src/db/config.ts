import fs from "node:fs";
import path from "node:path";

export function loadLocalEnv(): void {
  const envPath = path.resolve(process.cwd(), ".env");
  if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envPath);
  }
}

/**
 * Kimai lives in a separate database on the same MySQL server (cross-DB query);
 * the DB user needs SELECT on it. Override the schema name with KIMAI_DB_NAME.
 */
export const kimaiTable = (name: string, alias: string) =>
  `${process.env.KIMAI_DB_NAME || "synerget_kimai9"}.${name} as ${alias}`;

export interface MysqlConnectionConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

export function getMysqlConnectionConfig(): MysqlConnectionConfig {
  return {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "syn-staff-compliance",
  };
}
