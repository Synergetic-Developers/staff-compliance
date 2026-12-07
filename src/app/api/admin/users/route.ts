import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { db } from "@/db/knex";
import { auth, type OrgRef } from "@/lib/auth";
import { requireSession } from "@/lib/auth-server";
import {
  expandRoleGrants,
  parseRoleList,
  validateRolesScope,
  type AppRole,
} from "@/lib/roles";
import { adminCreateUserSchema } from "@/schemas/auth";

export async function GET() {
  const { error } = await requireSession(["admin"]);
  if (error) return error;

  const users = await db("user as u")
    .leftJoin("staff_profiles as sp", "sp.userId", "u.id")
    .select<{
      id: string;
      name: string;
      email: string;
      role: string | null;
      status: "active" | "deactivated" | null;
      mustResetPassword: boolean | number | null;
      lastLoginAt: string | null;
      createdAt: string;
    }[]>(
      "u.id",
      "u.name",
      "u.email",
      "u.role",
      "sp.status",
      "sp.mustResetPassword",
      "sp.lastLoginAt",
      "u.createdAt",
    )
    .orderBy("u.createdAt", "desc");

  const userIds = users.map((u) => u.id);
  const roleRows = userIds.length
    ? await db("user_roles as ur")
        .leftJoin("divisions as div", "div.id", "ur.divisionId")
        .leftJoin("departments as dept", "dept.id", "ur.departmentId")
        .whereIn("ur.userId", userIds)
        .whereNull("ur.revokedAt")
        .orderBy("ur.grantedAt")
        .select<{
          userId: string;
          role: AppRole;
          divisionId: string | null;
          divisionName: string | null;
          departmentId: string | null;
          departmentName: string | null;
        }[]>(
          "ur.userId",
          "ur.role",
          "ur.divisionId",
          "div.name as divisionName",
          "ur.departmentId",
          "dept.name as departmentName",
        )
    : [];

  return NextResponse.json(
    users.map((user) => {
      const grants = roleRows.filter((row) => row.userId === user.id);
      const roles =
        grants.length > 0
          ? [...new Set(grants.map((g) => g.role))]
          : parseRoleList(user.role);

      const divisionMap = new Map<string, OrgRef>();
      const departmentMap = new Map<string, OrgRef>();
      for (const grant of grants) {
        if (grant.divisionId && grant.divisionName) {
          divisionMap.set(grant.divisionId, {
            id: grant.divisionId,
            name: grant.divisionName,
          });
        }
        if (grant.departmentId && grant.departmentName) {
          departmentMap.set(grant.departmentId, {
            id: grant.departmentId,
            name: grant.departmentName,
          });
        }
      }

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        roles,
        status: user.status ?? "active",
        mustResetPassword: Boolean(user.mustResetPassword ?? false),
        divisions: [...divisionMap.values()],
        departments: [...departmentMap.values()],
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
      };
    }),
  );
}

export async function POST(request: Request) {
  const { session, error } = await requireSession(["admin"]);
  if (error) return error;

  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const parsed = adminCreateUserSchema.safeParse(
    body
      ? {
          divisionIds: [],
          departmentIds: [],
          mustResetPassword: true,
          ...body,
        }
      : null,
  );
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: parsed.error.issues[0]?.message ?? "Invalid user input",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const { name, mustResetPassword } = parsed.data;
  const roles = [...new Set(parsed.data.roles)];
  const divisionIds = roles.includes("division_lead")
    ? [...new Set(parsed.data.divisionIds)]
    : [];
  const departmentIds = roles.includes("department_lead")
    ? [...new Set(parsed.data.departmentIds)]
    : [];

  const scopeError = validateRolesScope(roles, divisionIds, departmentIds);
  if (scopeError) {
    return NextResponse.json({ message: scopeError }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const password =
    parsed.data.password?.trim() || process.env.DEFAULT_TEMP_PASSWORD?.trim();
  if (!password || password.length < 8) {
    return NextResponse.json(
      {
        message:
          "Provide a temporary password (at least 8 characters) or set DEFAULT_TEMP_PASSWORD.",
      },
      { status: 400 },
    );
  }

  if (divisionIds.length > 0) {
    const found = await db("divisions")
      .whereIn("id", divisionIds)
      .select<{ id: string }[]>("id");
    if (found.length !== divisionIds.length) {
      return NextResponse.json(
        { message: "One or more selected divisions do not exist." },
        { status: 400 },
      );
    }
  }

  if (departmentIds.length > 0) {
    const found = await db("departments")
      .whereIn("id", departmentIds)
      .select<{ id: string }[]>("id");
    if (found.length !== departmentIds.length) {
      return NextResponse.json(
        { message: "One or more selected departments do not exist." },
        { status: 400 },
      );
    }
  }

  const existing = await db("user").where({ email }).first("id");
  if (existing) {
    return NextResponse.json(
      { message: "A user with this email already exists." },
      { status: 409 },
    );
  }

  try {
    const created = await auth.api.createUser({
      body: {
        email,
        password,
        name,
        role: roles,
      },
      headers: await headers(),
    });

    const grants = expandRoleGrants(roles, divisionIds, departmentIds);

    await db.transaction(async (trx) => {
      const now = new Date();
      await trx("staff_profiles")
        .insert({
          id: randomUUID(),
          userId: created.user.id,
          status: "active",
          mustResetPassword,
          divisionId: divisionIds[0] ?? null,
          departmentId: departmentIds[0] ?? null,
          createdAt: now,
          updatedAt: now,
        })
        .onConflict("userId")
        .merge({
          status: "active",
          mustResetPassword,
          divisionId: divisionIds[0] ?? null,
          departmentId: departmentIds[0] ?? null,
          updatedAt: now,
        });

      if (grants.length > 0) {
        await trx("user_roles").insert(
          grants.map((grant) => ({
            id: randomUUID(),
            userId: created.user.id,
            role: grant.role,
            divisionId: grant.divisionId,
            departmentId: grant.departmentId,
            grantedBy: session.user.id,
            grantedAt: now,
          })),
        );
      }
    });

    return NextResponse.json(
      {
        id: created.user.id,
        name: created.user.name,
        email: created.user.email,
        roles,
        mustResetPassword,
        status: "active",
      },
      { status: 201 },
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create user";
    return NextResponse.json({ message }, { status: 400 });
  }
}
