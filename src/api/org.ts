import { api } from "@/api/client";
import type { CreateDepartmentInput, CreateDivisionInput } from "@/schemas/org";

export interface Division {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Department {
  id: string;
  name: string;
  description: string | null;
  divisionId: string | null;
  divisionName: string | null;
  createdAt: string;
  updatedAt: string;
}

export const getDivisions = () => api<Division[]>("/divisions");

export const createDivision = (input: CreateDivisionInput) =>
  api<Division>("/divisions", {
    method: "POST",
    body: JSON.stringify(input),
  });

export const getDepartments = () => api<Department[]>("/departments");

export const createDepartment = (input: CreateDepartmentInput) =>
  api<Department>("/departments", {
    method: "POST",
    body: JSON.stringify(input),
  });
