import type { Knex } from "knex";

/**
 * Creates application-domain tables separated from Better Auth's auth tables:
 * - divisions & departments
 * - staff_profiles (1:1 with Better Auth's `user.id` for account status & home org unit)
 * - user_roles (authoritative multi-role & scoped grant table with audit trail)
 */
export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("divisions", (table) => {
    table.string("id", 36).primary().notNullable();
    table.string("name", 255).notNullable().unique();
    table.string("code", 16).nullable().unique();
    table.text("description").nullable();
    table
      .timestamp("createdAt", { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw("CURRENT_TIMESTAMP(3)"));
    table
      .timestamp("updatedAt", { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw("CURRENT_TIMESTAMP(3)"));
  });

  await knex.schema.createTable("departments", (table) => {
    table.string("id", 36).primary().notNullable();
    table
      .string("divisionId", 36)
      .nullable()
      .references("id")
      .inTable("divisions")
      .onDelete("SET NULL");
    table.string("name", 255).notNullable().unique();
    table.text("description").nullable();
    table
      .timestamp("createdAt", { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw("CURRENT_TIMESTAMP(3)"));
    table
      .timestamp("updatedAt", { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw("CURRENT_TIMESTAMP(3)"));

    table.index(["divisionId"], "departments_divisionId_idx");
  });

  await knex.schema.createTable("staff_profiles", (table) => {
    table.string("id", 36).primary().notNullable();
    table
      .string("userId", 36)
      .notNullable()
      .unique()
      .references("id")
      .inTable("user")
      .onDelete("CASCADE");
    table
      .enum("status", ["active", "deactivated"])
      .notNullable()
      .defaultTo("active");
    table.boolean("mustResetPassword").notNullable().defaultTo(false);
    table
      .string("divisionId", 36)
      .nullable()
      .references("id")
      .inTable("divisions")
      .onDelete("SET NULL");
    table
      .string("departmentId", 36)
      .nullable()
      .references("id")
      .inTable("departments")
      .onDelete("SET NULL");
    table.timestamp("lastLoginAt", { precision: 3 }).nullable();
    table
      .timestamp("createdAt", { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw("CURRENT_TIMESTAMP(3)"));
    table
      .timestamp("updatedAt", { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw("CURRENT_TIMESTAMP(3)"));

    table.index(["divisionId"], "staff_profiles_divisionId_idx");
    table.index(["departmentId"], "staff_profiles_departmentId_idx");
  });

  await knex.schema.createTable("user_roles", (table) => {
    table.string("id", 36).primary().notNullable();
    table
      .string("userId", 36)
      .notNullable()
      .references("id")
      .inTable("user")
      .onDelete("CASCADE");
    table
      .enum("role", ["admin", "division_lead", "department_lead", "exco"])
      .notNullable();
    table
      .string("divisionId", 36)
      .nullable()
      .references("id")
      .inTable("divisions")
      .onDelete("CASCADE");
    table
      .string("departmentId", 36)
      .nullable()
      .references("id")
      .inTable("departments")
      .onDelete("CASCADE");
    table
      .string("grantedBy", 36)
      .nullable()
      .references("id")
      .inTable("user")
      .onDelete("SET NULL");
    table
      .timestamp("grantedAt", { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw("CURRENT_TIMESTAMP(3)"));
    table
      .string("revokedBy", 36)
      .nullable()
      .references("id")
      .inTable("user")
      .onDelete("SET NULL");
    table.timestamp("revokedAt", { precision: 3 }).nullable();
    table.text("revokeReason").nullable();

    table.index(["userId"], "user_roles_userId_idx");
    table.index(["divisionId"], "user_roles_divisionId_idx");
    table.index(["departmentId"], "user_roles_departmentId_idx");
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("user_roles");
  await knex.schema.dropTableIfExists("staff_profiles");
  await knex.schema.dropTableIfExists("departments");
  await knex.schema.dropTableIfExists("divisions");
}
