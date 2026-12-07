import type { Knex } from "knex";

/**
 * Creates Better Auth core tables (user, session, account, verification)
 * plus admin plugin fields (role, banned, banReason, banExpires, impersonatedBy)
 * using Better Auth's MySQL column types.
 */
export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("user", (table) => {
    table.string("id", 36).primary().notNullable();
    table.string("name", 255).notNullable();
    table.string("email", 255).notNullable().unique();
    // Required by Better Auth's core user schema even when requireEmailVerification is false
    table.boolean("emailVerified").notNullable().defaultTo(false);
    table.text("image").nullable();
    table.string("role", 255).nullable().defaultTo("user");
    table.boolean("banned").nullable().defaultTo(false);
    table.text("banReason").nullable();
    table.timestamp("banExpires", { precision: 3 }).nullable();
    table
      .timestamp("createdAt", { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw("CURRENT_TIMESTAMP(3)"));
    table
      .timestamp("updatedAt", { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw("CURRENT_TIMESTAMP(3)"));
  });

  await knex.schema.createTable("session", (table) => {
    table.string("id", 36).primary().notNullable();
    table.timestamp("expiresAt", { precision: 3 }).notNullable();
    table.string("token", 255).notNullable().unique();
    table.text("ipAddress").nullable();
    table.text("userAgent").nullable();
    table
      .string("userId", 36)
      .notNullable()
      .references("id")
      .inTable("user")
      .onDelete("CASCADE");
    table.string("impersonatedBy", 36).nullable();
    table
      .timestamp("createdAt", { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw("CURRENT_TIMESTAMP(3)"));
    table
      .timestamp("updatedAt", { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw("CURRENT_TIMESTAMP(3)"));

    table.index(["userId"], "session_userId_idx");
  });

  await knex.schema.createTable("account", (table) => {
    table.string("id", 36).primary().notNullable();
    table.text("accountId").notNullable();
    table.text("providerId").notNullable();
    table
      .string("userId", 36)
      .notNullable()
      .references("id")
      .inTable("user")
      .onDelete("CASCADE");
    table.text("accessToken").nullable();
    table.text("refreshToken").nullable();
    table.text("idToken").nullable();
    table.timestamp("accessTokenExpiresAt", { precision: 3 }).nullable();
    table.timestamp("refreshTokenExpiresAt", { precision: 3 }).nullable();
    table.text("scope").nullable();
    table.text("password").nullable();
    table
      .timestamp("createdAt", { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw("CURRENT_TIMESTAMP(3)"));
    table
      .timestamp("updatedAt", { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw("CURRENT_TIMESTAMP(3)"));

    table.index(["userId"], "account_userId_idx");
  });

  // Used by Better Auth for password-reset tokens (email verification is disabled in auth.ts)
  await knex.schema.createTable("verification", (table) => {
    table.string("id", 36).primary().notNullable();
    table.string("identifier", 255).notNullable();
    table.text("value").notNullable();
    table.timestamp("expiresAt", { precision: 3 }).notNullable();
    table
      .timestamp("createdAt", { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw("CURRENT_TIMESTAMP(3)"));
    table
      .timestamp("updatedAt", { precision: 3 })
      .notNullable()
      .defaultTo(knex.raw("CURRENT_TIMESTAMP(3)"));

    table.index(["identifier"], "verification_identifier_idx");
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("verification");
  await knex.schema.dropTableIfExists("account");
  await knex.schema.dropTableIfExists("session");
  await knex.schema.dropTableIfExists("user");
}
