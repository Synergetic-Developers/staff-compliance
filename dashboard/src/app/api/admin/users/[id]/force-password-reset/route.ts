import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/db/knex";
import { requireSession } from "@/lib/auth-server";
import { forcePasswordResetToggleSchema } from "@/schemas/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { session, error } = await requireSession(["admin"]);
  if (error) return error;

  const { id } = await context.params;
  if (id === session.user.id) {
    return NextResponse.json(
      { message: "You cannot force a reset on your own account." },
      { status: 403 },
    );
  }
  const body = await request.json().catch(() => null);
  const parsed = forcePasswordResetToggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: parsed.error.issues[0]?.message ?? "Invalid request body",
      },
      { status: 400 },
    );
  }

  const existing = await db("user").where({ id }).first<{ id: string }>("id");
  if (!existing) {
    return NextResponse.json({ message: "User not found." }, { status: 404 });
  }

  const mustResetPassword = parsed.data.value;

  await db.transaction(async (trx) => {
    const now = new Date();
    await trx("staff_profiles")
      .insert({
        id: randomUUID(),
        userId: id,
        status: "active",
        mustResetPassword,
        createdAt: now,
        updatedAt: now,
      })
      .onConflict("userId")
      .merge({
        mustResetPassword,
        updatedAt: now,
      });

    if (mustResetPassword) {
      await trx("session").where({ userId: id }).del();
    }
  });

  return NextResponse.json({
    id,
    mustResetPassword,
  });
}
