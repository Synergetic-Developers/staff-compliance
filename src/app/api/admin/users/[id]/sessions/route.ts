import { NextResponse } from "next/server";
import { db } from "@/db/knex";
import { requireSession } from "@/lib/auth-server";

/** Signs the user out of every device. They can sign back in. */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { error } = await requireSession(["admin"]);
  if (error) return error;

  const { id } = await context.params;
  const existing = await db("user").where({ id }).first<{ id: string }>("id");
  if (!existing) {
    return NextResponse.json({ message: "User not found." }, { status: 404 });
  }

  await db("session").where({ userId: id }).del();
  return NextResponse.json({ id });
}
