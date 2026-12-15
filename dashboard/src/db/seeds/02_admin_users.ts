import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import type { Knex } from "knex";
import type { AppRole } from "../../lib/roles";
import { fetchOrgUnits } from "../org";

interface SeedUser {
  name: string;
  email: string;
  role: AppRole;
  divisionName?: string;
  departmentName?: string;
}

const USERS: SeedUser[] = [
  { name: "Victor Wanyungu", email: "vwanyungu@synergetic.co.ke", role: "admin" },
  {
    name: "Damaris Njeri",
    email: "dnjeri@synergetic.co.ke",
    role: "division_lead",
    divisionName: "Corporate Services",
  },
  {
    name: "James Kitheka",
    email: "jkitheka@synergetic.co.ke",
    role: "department_lead",
    departmentName: "IT",
  },
];

/**
 * Idempotent: existing users keep their password and profile; only a missing
 * role grant is added. Scoped leads need their unit from the Kimai DB's `staff` table; until that
 * table exists and is populated they are skipped with a warning, so re-run `seed:run` after the
 * Kimai migrations and the staff import. New users must change DEFAULT_TEMP_PASSWORD on first login.
 */
export async function seed(knex: Knex): Promise<void> {
  const password = process.env.DEFAULT_TEMP_PASSWORD?.trim();
  if (!password || password.length < 8) {
    throw new Error(
      "Set DEFAULT_TEMP_PASSWORD (at least 8 characters) before seeding users.",
    );
  }
  const passwordHash = await hashPassword(password);
  const org = await fetchOrgUnits().catch((err) => {
    if (err?.code !== "ER_NO_SUCH_TABLE") throw err;
    return { divisions: [], departments: [] };
  });

  for (const entry of USERS) {
    await knex.transaction(async (trx) => {
      const divisionId = entry.divisionName
        ? org.divisions.find((d) => d.name.toLowerCase() === entry.divisionName!.toLowerCase())?.id
        : null;
      const departmentId = entry.departmentName
        ? org.departments.find((d) => d.name.toLowerCase() === entry.departmentName!.toLowerCase())?.id
        : null;
      if (divisionId === undefined || departmentId === undefined) {
        console.warn(
          `Skipped ${entry.email}: division/department not found in the Kimai staff table (not imported yet, or check the name).`,
        );
        return;
      }

      const email = entry.email.toLowerCase();
      const now = new Date();
      let userId = (await trx("user").where({ email }).first("id"))?.id as string | undefined;

      if (!userId) {
        userId = randomUUID();
        await trx("user").insert({
          id: userId,
          name: entry.name,
          email,
          emailVerified: true,
          role: entry.role,
          createdAt: now,
          updatedAt: now,
        });
        await trx("account").insert({
          id: randomUUID(),
          accountId: userId,
          providerId: "credential",
          userId,
          password: passwordHash,
          createdAt: now,
          updatedAt: now,
        });
        await trx("staff_profiles").insert({
          id: randomUUID(),
          userId,
          status: "active",
          mustResetPassword: true,
          divisionId,
          departmentId,
          createdAt: now,
          updatedAt: now,
        });
      }

      const grant = { userId, role: entry.role, divisionId, departmentId };
      const hasGrant = await trx("user_roles").where(grant).whereNull("revokedAt").first("id");
      if (!hasGrant) {
        await trx("user_roles").insert({ id: randomUUID(), ...grant, grantedAt: now });
      }

      console.log(`Seeded ${email} (${entry.role})`);
    });
  }
}
