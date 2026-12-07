import { z } from "zod";

export const createDivisionSchema = z.object({
  name: z.string().trim().min(2, "Division name is required").max(255),
  code: z
    .string()
    .trim()
    .max(16, "Code must be 16 characters or fewer")
    .optional()
    .or(z.literal("")),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
});

export type CreateDivisionInput = z.infer<typeof createDivisionSchema>;

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(2, "Department name is required").max(255),
  divisionId: z.string().uuid().nullable().optional(),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
});

export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;
