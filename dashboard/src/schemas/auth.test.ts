import { describe, expect, it } from "vitest";
import { expandRoleGrants } from "@/lib/roles";
import {
  adminCreateUserSchema,
  adminSetPasswordSchema,
  forceResetPasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "./auth";

describe("auth schemas", () => {
  it("validates a valid login payload", () => {
    const result = loginSchema.safeParse({
      email: "staff@company.com",
      password: "password123",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an invalid login email or short password", () => {
    const result = loginSchema.safeParse({
      email: "not-an-email",
      password: "short",
    });
    expect(result.success).toBe(false);
  });

  it("validates matching passwords on registration", () => {
    const result = registerSchema.safeParse({
      name: "Jane Doe",
      email: "jane@company.com",
      password: "password123",
      confirmPassword: "password123",
    });
    expect(result.success).toBe(true);
  });

  it("rejects mismatched passwords on registration", () => {
    const result = registerSchema.safeParse({
      name: "Jane Doe",
      email: "jane@company.com",
      password: "password123",
      confirmPassword: "different-password",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.confirmPassword).toContain(
        "Passwords do not match",
      );
    }
  });

  it("validates forgot password and reset password payloads", () => {
    expect(
      forgotPasswordSchema.safeParse({ email: "user@company.com" }).success,
    ).toBe(true);
    expect(
      resetPasswordSchema.safeParse({
        newPassword: "new-password-123",
        confirmPassword: "new-password-123",
      }).success,
    ).toBe(true);
  });

  it("rejects reusing current password in force reset", () => {
    const result = forceResetPasswordSchema.safeParse({
      currentPassword: "password123",
      newPassword: "password123",
      confirmPassword: "password123",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.newPassword).toContain(
        "Choose a password different from your current one",
      );
    }
  });

  it("enforces division/department requirements for multi-role assignments", () => {
    const divisionLeadMissing = adminCreateUserSchema.safeParse({
      name: "Lead One",
      email: "lead1@company.com",
      password: "password123",
      roles: ["exco", "division_lead"],
      divisionIds: [],
      departmentIds: [],
      mustResetPassword: true,
    });
    expect(divisionLeadMissing.success).toBe(false);

    const departmentLeadMissing = adminCreateUserSchema.safeParse({
      name: "Lead Two",
      email: "lead2@company.com",
      password: "password123",
      roles: ["department_lead"],
      divisionIds: [],
      departmentIds: [],
      mustResetPassword: true,
    });
    expect(departmentLeadMissing.success).toBe(false);

    const multiRoleValid = adminCreateUserSchema.safeParse({
      name: "Multi Lead",
      email: "multi@company.com",
      password: "password123",
      roles: ["exco", "division_lead", "department_lead"],
      divisionIds: ["550e8400-e29b-41d4-a716-446655440000"],
      departmentIds: ["660e8400-e29b-41d4-a716-446655440000"],
      mustResetPassword: false,
    });
    expect(multiRoleValid.success).toBe(true);
  });

  it("accepts an admin-set password of 8 to 128 characters only", () => {
    expect(adminSetPasswordSchema.safeParse({ password: "12345678" }).success).toBe(true);
    expect(adminSetPasswordSchema.safeParse({ password: "short" }).success).toBe(false);
    expect(adminSetPasswordSchema.safeParse({ password: "x".repeat(129) }).success).toBe(false);
    expect(adminSetPasswordSchema.safeParse({}).success).toBe(false);
  });

  it("expands multiple roles and scopes into individual grant rows", () => {
    const grants = expandRoleGrants(
      ["exco", "division_lead", "department_lead"],
      ["div-1", "div-2"],
      ["dept-1"],
    );
    expect(grants).toEqual([
      { role: "exco", divisionId: null, departmentId: null },
      { role: "division_lead", divisionId: "div-1", departmentId: null },
      { role: "division_lead", divisionId: "div-2", departmentId: null },
      { role: "department_lead", divisionId: null, departmentId: "dept-1" },
    ]);
  });
});
