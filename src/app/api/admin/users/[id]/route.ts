import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/db/knex";
import { requireSession } from "@/lib/auth-server";
import {
  expandRoleGrants,
  grantKey,
  validateRolesScope,
  type AppRole,
} from "@/lib/roles";
import { adminUpdateUserRoleSchema } from "@/schemas/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { session, error } = await requireSession(["admin"]);
  if (error) return error;

  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const parsed = adminUpdateUserRoleSchema.safeParse(
    body ? { divisionIds: [], departmentIds: [], ...body } : null,
  );
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: parsed.error.issues[0]?.message ?? "Invalid user update",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const target = await db("user as u")
    .leftJoin("staff_profiles as sp", "sp.userId", "u.id")
    .where("u.id", id)
    .first<{
      id: string;
      status: string | null;
    }>("u.id", "sp.status");

  if (!target) {
    return NextResponse.json({ message: "User not found." }, { status: 404 });
  }

  const roles = [...new Set(parsed.data.roles)];
  const divisionIds = roles.includes("division_lead")
    ? [...new Set(parsed.data.divisionIds)]
    : [];
  const departmentIds = roles.includes("department_lead")
    ? [...new Set(parsed.data.departmentIds)]
    : [];
  const status = parsed.data.status ?? target.status ?? "active";

  if (id === session.user.id && status === "deactivated") {
    return NextResponse.json(
      { message: "You cannot deactivate your own account." },
      { status: 403 },
    );
  }

  if (id === session.user.id && !roles.includes("admin")) {
    return NextResponse.json(
      { message: "You cannot remove your own admin role." },
      { status: 403 },
    );
  }

  const scopeError = validateRolesScope(roles, divisionIds, departmentIds);
  if (scopeError) {
    return NextResponse.json({ message: scopeError }, { status: 400 });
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

  const desiredGrants = expandRoleGrants(roles, divisionIds, departmentIds);
  const desiredKeys = new Set(desiredGrants.map(grantKey));
  let grantsChanged = false;

  await db.transaction(async (trx) => {
    const now = new Date();
    const activeGrants = await trx("user_roles")
      .where({ userId: id })
      .whereNull("revokedAt")
      .select<{
        id: string;
        role: AppRole;
        divisionId: string | null;
        departmentId: string | null;
      }[]>("id", "role", "divisionId", "departmentId");

    const activeByKey = new Map(
      activeGrants.map((grant) => [grantKey(grant), grant.id]),
    );

    const toRevokeIds = activeGrants
      .filter((grant) => !desiredKeys.has(grantKey(grant)))
      .map((grant) => grant.id);

    const toInsert = desiredGrants.filter(
      (grant) => !activeByKey.has(grantKey(grant)),
    );

    grantsChanged = toRevokeIds.length > 0 || toInsert.length > 0;

    if (toRevokeIds.length > 0) {
      await trx("user_roles").whereIn("id", toRevokeIds).update({
        revokedBy: session.user.id,
        revokedAt: now,
        revokeReason: "Role assignment updated",
      });
    }

    if (toInsert.length > 0) {
      await trx("user_roles").insert(
        toInsert.map((grant) => ({
          id: randomUUID(),
          userId: id,
          role: grant.role,
          divisionId: grant.divisionId,
          departmentId: grant.departmentId,
          grantedBy: session.user.id,
          grantedAt: now,
        })),
      );
    }

    await trx("user")
      .where({ id })
      .update({
        role: roles.join(","),
        updatedAt: now,
      });

    await trx("staff_profiles")
      .insert({
        id: randomUUID(),
        userId: id,
        divisionId: divisionIds[0] ?? null,
        departmentId: departmentIds[0] ?? null,
        status,
        createdAt: now,
        updatedAt: now,
      })
      .onConflict("userId")
      .merge({
        divisionId: divisionIds[0] ?? null,
        departmentId: departmentIds[0] ?? null,
        status,
        updatedAt: now,
      });

    if (grantsChanged || status === "deactivated") {
      await trx("session").where({ userId: id }).del();
    }
  });

  return NextResponse.json({
    id,
    roles,
    divisionIds,
    departmentIds,
    status,
  });
}
