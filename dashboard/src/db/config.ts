import fs from "node:fs";
import path from "node:path";

export function loadLocalEnv(): void {
  const envPath = path.resolve(process.cwd(), ".env");
  if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envPath);
  }
}

export interface MysqlConnectionConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  allowPublicKeyRetrieval: boolean;
}

// MySQL 8.4 (caching_sha2_password) over plain TCP needs the server's RSA key. Only enable on a private
// network (the compose stack); a hosted DB should use TLS instead.
const allowPublicKeyRetrieval = process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === "true";

export function getMysqlConnectionConfig(): MysqlConnectionConfig {
  return {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "syn-staff-compliance",
    allowPublicKeyRetrieval,
  };
}

/**
 * Kimai runs on its own MySQL server (KIMAI_DB_*). The app only reads it, so the default user
 * needs SELECT. `migrate: true` is for the Kimai Knex migrations (staff table + view), which
 * need CREATE / CREATE VIEW; KIMAI_DB_MIGRATE_USER / KIMAI_DB_MIGRATE_PASSWORD override the user.
 */
export function getKimaiConnectionConfig({ migrate = false } = {}): MysqlConnectionConfig {
  const migrateUser = migrate ? process.env.KIMAI_DB_MIGRATE_USER : undefined;
  return {
    host: process.env.KIMAI_DB_HOST || "127.0.0.1",
    port: Number(process.env.KIMAI_DB_PORT || 3306),
    user: migrateUser || process.env.KIMAI_DB_USER || "root",
    password: migrateUser
      ? process.env.KIMAI_DB_MIGRATE_PASSWORD || ""
      : process.env.KIMAI_DB_PASSWORD || "",
    database: process.env.KIMAI_DB_NAME || "kimai",
    allowPublicKeyRetrieval,
  };
}
