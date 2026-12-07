"use client";

import { useQuery } from "@tanstack/react-query";
import { getDepartments, getDivisions } from "@/api/org";
import { queryKeys } from "@/api/query-keys";
import { getAdminUsers } from "@/api/users";
import { CreateUserForm } from "@/components/admin/CreateUserForm";
import { OrgUnitForms } from "@/components/admin/OrgUnitForms";
import { UsersListCard } from "@/components/admin/UsersListCard";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";

function AdminUsersContent() {
  const {
    data: divisions = [],
    isLoading: divisionsLoading,
    error: divisionsError,
  } = useQuery({
    queryKey: queryKeys.divisions.all,
    queryFn: getDivisions,
  });

  const {
    data: departments = [],
    isLoading: departmentsLoading,
    error: departmentsError,
  } = useQuery({
    queryKey: queryKeys.departments.all,
    queryFn: getDepartments,
  });

  const {
    data: users = [],
    isLoading: usersLoading,
    error: usersError,
  } = useQuery({
    queryKey: queryKeys.users.all,
    queryFn: getAdminUsers,
  });

  const isLoading = divisionsLoading || departmentsLoading || usersLoading;
  const error = divisionsError ?? departmentsError ?? usersError;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & organizational units"
        description="Manage divisions, departments, user roles, and forced password resets."
      />

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error instanceof Error ? error.message : "Failed to load admin data"}
        </p>
      ) : (
        <div className="space-y-6">
          <OrgUnitForms divisions={divisions} />
          <CreateUserForm divisions={divisions} departments={departments} />
          <UsersListCard users={users} />
        </div>
      )}
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <ProtectedRoute roles={["admin"]}>
      <AdminUsersContent />
    </ProtectedRoute>
  );
}
