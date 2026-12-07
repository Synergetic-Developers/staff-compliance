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

const DEPARTMENTS = [
  { name: "Projects", divisionCode: "PROJ", description: "Project management and delivery" },
  { name: "HSSE", divisionCode: "HSSE", description: "Health, safety, security, and environment" },
  { name: "Legal", divisionCode: "LEG", description: "Legal and regulatory affairs" },
  { name: "Commercial", divisionCode: "COM", description: "Sales and business development" },
  { name: "Finance", divisionCode: "FIN", description: "Financial management and reporting" },
  { name: "IT", divisionCode: "IT", description: "Information technology and support" },
  { name: "People", divisionCode: "PPL", description: "Human capital and talent management" },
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
    const existing = await knex("departments")
      .where({ name: department.name })
      .first("id");
    if (!existing) {
      await knex("departments").insert({
        id: randomUUID(),
        name: department.name,
        description: department.description,
        divisionId: divisionByCode.get(department.divisionCode) ?? null,
      });
    }
  }
}
