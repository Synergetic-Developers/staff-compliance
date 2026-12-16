import { api } from "@/api/client";
import type { OrgRef } from "@/lib/auth";
import type { AppRole } from "@/lib/roles";
import type {
  AdminCreateUserInput,
  AdminUpdateUserRoleInput,
} from "@/schemas/auth";

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  roles: AppRole[];
  status: "active" | "deactivated";
  mustResetPassword: boolean;
  divisions: OrgRef[];
  departments: OrgRef[];
  lastLoginAt: string | null;
  createdAt: string;
}

export const getAdminUsers = () => api<AdminUserItem[]>("/admin/users");

export const createAdminUser = (input: AdminCreateUserInput) =>
  api<AdminUserItem>("/admin/users", {
    method: "POST",
    body: JSON.stringify(input),
  });

export const updateAdminUser = (id: string, input: AdminUpdateUserRoleInput) =>
  api<{ id: string }>(`/admin/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });

export const removeUserSessions = (id: string) =>
  api<{ id: string }>(`/admin/users/${id}/sessions`, { method: "DELETE" });

export const setAdminUserPassword = (id: string, password: string, currentPassword?: string) =>
  api<{ id: string; mustResetPassword: boolean }>(`/admin/users/${id}/password`, {
    method: "PUT",
    body: JSON.stringify({ password, currentPassword }),
  });

export const toggleForcePasswordReset =(id: string, value: boolean) =>
  api<{ id: string; mustResetPassword: boolean }>(
    `/admin/users/${id}/force-password-reset`,
    {
      method: "PATCH",
      body: JSON.stringify({ value }),
    },
  );
