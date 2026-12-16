import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { db } from "@/db/knex";
import { auth } from "@/lib/auth";
import { requireSession } from "@/lib/auth-server";
import { adminSetPasswordSchema } from "@/schemas/auth";

/** Sets a new password for the user, signs them out and makes them choose their own at next sign-in. */
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { session, error } = await requireSession(["admin"]);
  if (error) return error;

  const { id } = await context.params;
  const parsed = adminSetPasswordSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message ?? "Invalid request body" },
      { status: 400 },
    );
  }

  // Your own password: needs the current one, keeps you signed in, no forced reset.
  if (id === session.user.id) {
    const { currentPassword, password } = parsed.data;
    if (!currentPassword) {
      return NextResponse.json(
        { message: "Current password is required." },
        { status: 400 },
      );
    }
    try {
      await auth.api.changePassword({
        body: { currentPassword, newPassword: password, revokeOtherSessions: true },
        headers: await headers(),
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to change password";
      return NextResponse.json({ message }, { status: 400 });
    }
    return NextResponse.json({ id, mustResetPassword: false });
  }

  const existing = await db("user").where({ id }).first<{ id: string }>("id");
  if (!existing) {
    return NextResponse.json({ message: "User not found." }, { status: 404 });
  }

  try {
    await auth.api.setUserPassword({
      body: { userId: id, newPassword: parsed.data.password },
      headers: await headers(),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to change password";
    return NextResponse.json({ message }, { status: 400 });
  }

  await db.transaction(async (trx) => {
    const now = new Date();
    await trx("staff_profiles")
      .insert({
        id: randomUUID(),
        userId: id,
        status: "active",
        mustResetPassword: true,
        createdAt: now,
        updatedAt: now,
      })
      .onConflict("userId")
      .merge({ mustResetPassword: true, updatedAt: now });
    await trx("session").where({ userId: id }).del();
  });

  return NextResponse.json({ id, mustResetPassword: true });
}
