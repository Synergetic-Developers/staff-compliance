import { randomUUID } from "node:crypto";
import { APIError, betterAuth, type BetterAuthOptions } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { admin, customSession } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { db } from "@/db/knex";
import { mysqlPool } from "@/db/mysql-pool";
import { sendPasswordResetMail } from "@/lib/mail";
import { passwordResetEmailHtml } from "@/lib/reset-email";
import { parseRoleList, type AppRole } from "@/lib/roles";

export interface UserRoleScope {
  id: string;
  role: AppRole;
  divisionId: string | null;
  divisionName: string | null;
  departmentId: string | null;
  departmentName: string | null;
}

export interface OrgRef {
  id: string;
  name: string;
}

const RESET_TOKEN_TTL_SECONDS = 15 * 60;

const authOptions = {
  database: mysqlPool,
  baseURL: process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_APP_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    // Accounts are created by admins only (admin plugin createUser is unaffected).
    disableSignUp: true,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: RESET_TOKEN_TTL_SECONDS,
    async sendResetPassword({ user, url }) {
      const profile = await db("staff_profiles")
        .where({ userId: user.id })
        .first<{ status: string }>("status");

      if (profile?.status === "deactivated") {
        return;
      }

      const result = await sendPasswordResetMail({
        to: user.email,
        subject: "Reset your Staff Compliance password",
        html: passwordResetEmailHtml({
          resetUrl: url,
          recipientName: user.name,
        }),
      });

      if (result.status === "error") {
        throw new Error(result.message);
      }
    },
    async onPasswordReset({ user }) {
      await db("staff_profiles").where({ userId: user.id }).update({
        mustResetPassword: false,
        updatedAt: new Date(),
      });
    },
  },
  databaseHooks: {
    user: {
      create: {
        async after(user) {
          const now = new Date();
          await db("staff_profiles")
            .insert({
              id: randomUUID(),
              userId: user.id,
              status: "active",
              mustResetPassword: false,
              divisionId: null,
              departmentId: null,
              createdAt: now,
              updatedAt: now,
            })
            .onConflict("userId")
            .ignore();
        },
      },
    },
    session: {
      create: {
        async before(session) {
          const profile = await db("staff_profiles")
            .where({ userId: session.userId })
            .first<{ status: string }>("status");

          if (profile?.status === "deactivated") {
            throw new APIError("FORBIDDEN", {
              message:
                "This account is deactivated. Contact an administrator.",
            });
          }

          return { data: session };
        },
        async after(session) {
          await db("staff_profiles")
            .where({ userId: session.userId })
            .update({ lastLoginAt: new Date() });
        },
      },
    },
  },
  plugins: [
    admin({
      defaultRole: "department_lead",
      adminRoles: ["admin"],
      roles: {
        admin: adminAc,
        division_lead: userAc,
        department_lead: userAc,
        exco: userAc,
      },
    }),
  ],
} satisfies BetterAuthOptions;

export const auth = betterAuth({
  ...authOptions,
  plugins: [
    ...authOptions.plugins,
    customSession(async ({ user, session }) => {
      const [profile, roleRows] = await Promise.all([
        db("staff_profiles as sp")
          .leftJoin("divisions as div", "div.id", "sp.divisionId")
          .leftJoin("departments as dept", "dept.id", "sp.departmentId")
          .where("sp.userId", user.id)
          .first<{
            status: "active" | "deactivated";
            mustResetPassword: boolean | number;
            divisionId: string | null;
            divisionName: string | null;
            departmentId: string | null;
            departmentName: string | null;
          }>(
            "sp.status",
            "sp.mustResetPassword",
            "sp.divisionId",
            "div.name as divisionName",
            "sp.departmentId",
            "dept.name as departmentName",
          ),
        db("user_roles as ur")
          .leftJoin("divisions as div", "div.id", "ur.divisionId")
          .leftJoin("departments as dept", "dept.id", "ur.departmentId")
          .where("ur.userId", user.id)
          .whereNull("ur.revokedAt")
          .orderBy("ur.grantedAt")
          .select<UserRoleScope[]>(
            "ur.id",
            "ur.role",
            "ur.divisionId",
            "div.name as divisionName",
            "ur.departmentId",
            "dept.name as departmentName",
          ),
      ]);

      const roles: AppRole[] =
        roleRows.length > 0
          ? [...new Set(roleRows.map((row) => row.role))]
          : parseRoleList(user.role);

      const divisionMap = new Map<string, OrgRef>();
      const departmentMap = new Map<string, OrgRef>();
      for (const row of roleRows) {
        if (row.divisionId && row.divisionName) {
          divisionMap.set(row.divisionId, {
            id: row.divisionId,
            name: row.divisionName,
          });
        }
        if (row.departmentId && row.departmentName) {
          departmentMap.set(row.departmentId, {
            id: row.departmentId,
            name: row.departmentName,
          });
        }
      }

      const divisions = [...divisionMap.values()];
      const departments = [...departmentMap.values()];

      return {
        user: {
          ...user,
          role: roles.join(","),
          roles,
          status: (profile?.status ?? "active") as "active" | "deactivated",
          mustResetPassword: Boolean(profile?.mustResetPassword ?? false),
          divisionId: profile?.divisionId ?? divisions[0]?.id ?? null,
          divisionName: profile?.divisionName ?? divisions[0]?.name ?? null,
          departmentId: profile?.departmentId ?? departments[0]?.id ?? null,
          departmentName:
            profile?.departmentName ?? departments[0]?.name ?? null,
          divisionIds: divisions.map((d) => d.id),
          departmentIds: departments.map((d) => d.id),
          divisions,
          departments,
          scopes: roleRows,
        },
        session,
      };
    }, authOptions),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
