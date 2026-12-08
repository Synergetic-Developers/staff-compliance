import { randomUUID } from "node:crypto";
import type { Knex } from "knex";

const DIVISIONS = [
  { name: "TLM", code: "TLM", description: "Engineering and infrastructure" },
  { name: "Mechanical", code: "MECH", description: "Engineering and infrastructure" },
  { name: "Civil", code: "CIVIL", description: "Engineering and infrastructure" },
  { name: "Development Management", code: "DEV", description: "Engineering and infrastructure" },
  { name: "Electrical", code: "ELE", description: "Engineering and infrastructure" },
  { name: "Corporate Services", code: "COR", description: "Engineering and infrastructure" },
];

// divisionCode must be a code from DIVISIONS; omitted = not tied to one division.
const DEPARTMENTS: { name: string; divisionCode?: string; description: string }[] = [
  { name: "Projects", description: "Project management and delivery" },
  { name: "HSSE", description: "Health, safety, security, and environment" },
  { name: "Legal", divisionCode: "COR", description: "Legal and regulatory affairs" },
  { name: "Commercial", description: "Sales and business development" },
  { name: "Finance", divisionCode: "COR", description: "Financial management and reporting" },
  { name: "IT", divisionCode: "COR", description: "Information technology and support" },
  { name: "People", divisionCode: "COR", description: "Human capital and talent management" },
];

export async function seed(knex: Knex): Promise<void> {
  for (const division of DIVISIONS) {
    const existing = await knex("divisions")
      .where({ name: division.name })
      .first("id");
    if (!existing) {
      await knex("divisions").insert({
        id: randomUUID(),
        name: division.name,
        code: division.code,
        description: division.description,
      });
    }
  }

  const divisionRows = await knex("divisions").select("id", "code");
  const divisionByCode = new Map(
    divisionRows.map((row: { id: string; code: string | null }) => [row.code, row.id]),
  );

  for (const department of DEPARTMENTS) {
    const divisionId = department.divisionCode
      ? (divisionByCode.get(department.divisionCode) ?? null)
      : null;
    const existing = await knex("departments")
      .where({ name: department.name })
      .first("id", "divisionId");
    if (!existing) {
      await knex("departments").insert({
        id: randomUUID(),
        name: department.name,
        description: department.description,
        divisionId,
      });
    } else if (divisionId && !existing.divisionId) {
      // Backfill only; never override a division an admin chose.
      await knex("departments").where({ id: existing.id }).update({ divisionId });
    }
  }
}
