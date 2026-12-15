import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { db } from "@/db/knex";
import { auth } from "@/lib/auth";
import { requireSession } from "@/lib/auth-server";
import { forceResetPasswordSchema } from "@/schemas/auth";

export async function POST(request: Request) {
  const { session, error } = await requireSession(undefined, {
    allowPasswordResetPending: true,
  });
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = forceResetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message:
          parsed.error.issues[0]?.message ?? "Invalid password reset input",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    await auth.api.changePassword({
      body: {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        revokeOtherSessions: true,
      },
      headers: await headers(),
    });

    await db("staff_profiles").where({ userId: session.user.id }).update({
      mustResetPassword: false,
      updatedAt: new Date(),
    });

    return NextResponse.json({
      status: true,
      message: "Password updated",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update password";
    const status = message.toLowerCase().includes("invalid password")
      ? 400
      : 500;
    return NextResponse.json({ message }, { status });
  }
}
