import { z } from "zod";
import { APP_ROLES } from "@/lib/roles";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters"),
    email: z.string().trim().email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Please confirm your password"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    newPassword: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Please confirm your password"),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const forceResetPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Please confirm your new password"),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    message: "Choose a password different from your current one",
    path: ["newPassword"],
  });

export type ForceResetPasswordInput = z.infer<typeof forceResetPasswordSchema>;

export const adminCreateUserSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters"),
    email: z.string().trim().email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .optional()
      .or(z.literal("")),
    roles: z.array(z.enum(APP_ROLES)).min(1, "Select at least one role"),
    divisionIds: z.array(z.string().min(1).max(150)),
    departmentIds: z.array(z.string().min(1).max(150)),
    mustResetPassword: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (
      values.roles.includes("division_lead") &&
      values.divisionIds.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select at least one division for a Division Lead",
        path: ["divisionIds"],
      });
    }
    if (
      values.roles.includes("department_lead") &&
      values.departmentIds.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select at least one department for a Department Lead",
        path: ["departmentIds"],
      });
    }
  });

export type AdminCreateUserInput = z.infer<typeof adminCreateUserSchema>;

export const adminUpdateUserRoleSchema = z
  .object({
    roles: z.array(z.enum(APP_ROLES)).min(1, "Select at least one role"),
    divisionIds: z.array(z.string().min(1).max(150)),
    departmentIds: z.array(z.string().min(1).max(150)),
    status: z.enum(["active", "deactivated"]).optional(),
  })
  .superRefine((values, ctx) => {
    if (
      values.roles.includes("division_lead") &&
      values.divisionIds.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select at least one division for a Division Lead",
        path: ["divisionIds"],
      });
    }
    if (
      values.roles.includes("department_lead") &&
      values.departmentIds.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select at least one department for a Department Lead",
        path: ["departmentIds"],
      });
    }
  });

export type AdminUpdateUserRoleInput = z.infer<
  typeof adminUpdateUserRoleSchema
>;

export const adminSetPasswordSchema = z.object({
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be at most 128 characters"),
  /** Required only when an admin changes their own password. */
  currentPassword: z.string().optional(),
});

export const forcePasswordResetToggleSchema = z.object({
  value: z.boolean(),
});

export type ForcePasswordResetToggleInput = z.infer<
  typeof forcePasswordResetToggleSchema
>;
