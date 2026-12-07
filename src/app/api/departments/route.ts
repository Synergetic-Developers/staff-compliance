import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/db/knex";
import { requireSession } from "@/lib/auth-server";
import { createDepartmentSchema } from "@/schemas/org";

export async function GET() {
  const { error } = await requireSession();
  if (error) return error;

  const departments = await db("departments as dept")
    .leftJoin("divisions as div", "div.id", "dept.divisionId")
    .select(
      "dept.id",
      "dept.name",
      "dept.description",
      "dept.divisionId",
      "div.name as divisionName",
      "dept.createdAt",
      "dept.updatedAt",
    )
    .orderBy("dept.name");

  return NextResponse.json(departments);
}

export async function POST(request: Request) {
  const { error } = await requireSession(["admin"]);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = createDepartmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: parsed.error.issues[0]?.message ?? "Invalid department input",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const name = parsed.data.name;
  const divisionId = parsed.data.divisionId ?? null;
  const description = parsed.data.description?.trim() || null;

  if (divisionId) {
    const division = await db("divisions")
      .where({ id: divisionId })
      .first("id");
    if (!division) {
      return NextResponse.json(
        { message: "Selected division does not exist." },
        { status: 400 },
      );
    }
  }

  const existing = await db("departments").where({ name }).first("id");
  if (existing) {
    return NextResponse.json(
      { message: "A department with this name already exists." },
      { status: 409 },
    );
  }

  const id = randomUUID();
  const now = new Date();
  await db("departments").insert({
    id,
    name,
    divisionId,
    description,
    createdAt: now,
    updatedAt: now,
  });

  const department = await db("departments as dept")
    .leftJoin("divisions as div", "div.id", "dept.divisionId")
    .where("dept.id", id)
    .first(
      "dept.id",
      "dept.name",
      "dept.description",
      "dept.divisionId",
      "div.name as divisionName",
      "dept.createdAt",
      "dept.updatedAt",
    );

  return NextResponse.json(department, { status: 201 });
}
