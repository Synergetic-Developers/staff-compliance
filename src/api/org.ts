import { api } from "@/api/client";

// Org units come from Kimai teams (ids are Kimai team ids) and are read-only.
export interface Division {
  id: string;
  name: string;
}

export interface Department {
  id: string;
  name: string;
  divisionId: string | null;
  divisionName: string | null;
}

export const getDivisions = () => api<Division[]>("/divisions");

export const getDepartments = () => api<Department[]>("/departments");
