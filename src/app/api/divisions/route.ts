import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/db/knex";
import { requireSession } from "@/lib/auth-server";
import { createDivisionSchema } from "@/schemas/org";

export async function GET() {
  const { error } = await requireSession();
  if (error) return error;

  const divisions = await db("divisions")
    .select("id", "name", "code", "description", "createdAt", "updatedAt")
    .orderBy("name");

  return NextResponse.json(divisions);
}

export async function POST(request: Request) {
  const { error } = await requireSession(["admin"]);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = createDivisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: parsed.error.issues[0]?.message ?? "Invalid division input",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const name = parsed.data.name;
  const code = parsed.data.code?.trim().toUpperCase() || null;
  const description = parsed.data.description?.trim() || null;

  const existing = await db("divisions")
    .where({ name })
    .orWhere((qb) => {
      if (code) qb.where({ code });
      else qb.whereRaw("1 = 0");
    })
    .first("id");

  if (existing) {
    return NextResponse.json(
      { message: "A division with this name or code already exists." },
      { status: 409 },
    );
  }

  const id = randomUUID();
  const now = new Date();
  await db("divisions").insert({
    id,
    name,
    code,
    description,
    createdAt: now,
    updatedAt: now,
  });

  const division = await db("divisions")
    .where({ id })
    .first("id", "name", "code", "description", "createdAt", "updatedAt");

  return NextResponse.json(division, { status: 201 });
}
