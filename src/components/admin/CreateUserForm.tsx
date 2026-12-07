"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { Department, Division } from "@/api/org";
import { queryKeys } from "@/api/query-keys";
import { createAdminUser } from "@/api/users";
import { FormField } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { APP_ROLES, ROLE_LABELS, type AppRole } from "@/lib/roles";
import {
  adminCreateUserSchema,
  type AdminCreateUserInput,
} from "@/schemas/auth";

interface CreateUserFormProps {
  divisions: Division[];
  departments: Department[];
}

function toggleArrayItem<T extends string>(list: readonly T[], item: T): T[] {
  return list.includes(item)
    ? list.filter((entry) => entry !== item)
    : [...list, item];
}

export function CreateUserForm({
  divisions,
  departments,
}: CreateUserFormProps) {
  const queryClient = useQueryClient();

  const form = useForm<AdminCreateUserInput>({
    resolver: zodResolver(adminCreateUserSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      roles: ["department_lead"],
      divisionIds: [],
      departmentIds: [],
      mustResetPassword: true,
    },
  });

  const selectedRoles = form.watch("roles");
  const selectedDivisions = form.watch("divisionIds");
  const selectedDepartments = form.watch("departmentIds");

  const { mutate: submitUser, isPending } = useMutation({
    mutationFn: createAdminUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      form.reset({
        name: "",
        email: "",
        password: "",
        roles: ["department_lead"],
        divisionIds: [],
        departmentIds: [],
        mustResetPassword: true,
      });
      toast.success("User created");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to create user");
    },
  });

  const handleToggleRole = (role: AppRole) => {
    const next = toggleArrayItem(selectedRoles, role);
    form.setValue("roles", next, { shouldValidate: true });
    if (!next.includes("division_lead")) {
      form.setValue("divisionIds", [], { shouldValidate: true });
    }
    if (!next.includes("department_lead")) {
      form.setValue("departmentIds", [], { shouldValidate: true });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Create user</CardTitle>
        <CardDescription>
          Assign one or more roles and organizational units. New users can be
          required to change their temporary password on first sign-in.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={form.handleSubmit((values) => submitUser(values))}
          className="grid grid-cols-1 gap-4 md:grid-cols-2"
          noValidate
        >
          <FormField
            label="Full name"
            htmlFor="user-name"
            error={form.formState.errors.name?.message}
          >
            <Input
              id="user-name"
              placeholder="Jane Doe"
              {...form.register("name")}
            />
          </FormField>

          <FormField
            label="Email"
            htmlFor="user-email"
            error={form.formState.errors.email?.message}
          >
            <Input
              id="user-email"
              type="email"
              placeholder="jane@company.com"
              {...form.register("email")}
            />
          </FormField>

          <FormField
            label="Temporary password"
            htmlFor="user-password"
            description="Leave blank only if DEFAULT_TEMP_PASSWORD is configured."
            error={form.formState.errors.password?.message}
            className="md:col-span-2"
          >
            <Input
              id="user-password"
              type="password"
              placeholder="At least 8 characters"
              {...form.register("password")}
            />
          </FormField>

          <div className="space-y-2 md:col-span-2">
            <span className="text-sm font-medium leading-none">Roles</span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {APP_ROLES.map((role) => (
                <label
                  key={role}
                  className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-input"
                    checked={selectedRoles.includes(role)}
                    onChange={() => handleToggleRole(role)}
                  />
                  <span>{ROLE_LABELS[role]}</span>
                </label>
              ))}
            </div>
            {form.formState.errors.roles?.message && (
              <p className="text-xs font-medium text-destructive">
                {form.formState.errors.roles.message}
              </p>
            )}
          </div>

          {selectedRoles.includes("division_lead") && (
            <div className="space-y-2">
              <span className="text-sm font-medium leading-none">
                Assigned divisions
              </span>
              <div className="space-y-2 rounded-md border p-3">
                {divisions.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Create a division above first.
                  </p>
                ) : (
                  divisions.map((division) => (
                    <label
                      key={division.id}
                      className="flex cursor-pointer items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-input"
                        checked={selectedDivisions.includes(division.id)}
                        onChange={() =>
                          form.setValue(
                            "divisionIds",
                            toggleArrayItem(selectedDivisions, division.id),
                            { shouldValidate: true },
                          )
                        }
                      />
                      <span>{division.name}</span>
                    </label>
                  ))
                )}
              </div>
              {form.formState.errors.divisionIds?.message && (
                <p className="text-xs font-medium text-destructive">
                  {form.formState.errors.divisionIds.message}
                </p>
              )}
            </div>
          )}

          {selectedRoles.includes("department_lead") && (
            <div className="space-y-2">
              <span className="text-sm font-medium leading-none">
                Assigned departments
              </span>
              <div className="space-y-2 rounded-md border p-3">
                {departments.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Create a department above first.
                  </p>
                ) : (
                  departments.map((department) => (
                    <label
                      key={department.id}
                      className="flex cursor-pointer items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-input"
                        checked={selectedDepartments.includes(department.id)}
                        onChange={() =>
                          form.setValue(
                            "departmentIds",
                            toggleArrayItem(selectedDepartments, department.id),
                            { shouldValidate: true },
                          )
                        }
                      />
                      <span>{department.name}</span>
                    </label>
                  ))
                )}
              </div>
              {form.formState.errors.departmentIds?.message && (
                <p className="text-xs font-medium text-destructive">
                  {form.formState.errors.departmentIds.message}
                </p>
              )}
            </div>
          )}

          <div className="flex items-center gap-2 md:col-span-2">
            <input
              id="must-reset-password"
              type="checkbox"
              className="h-4 w-4 rounded border-input"
              {...form.register("mustResetPassword")}
            />
            <label
              htmlFor="must-reset-password"
              className="text-sm text-foreground"
            >
              Force password reset on first sign-in
            </label>
          </div>

          <div className="md:col-span-2">
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating user...</span>
                </>
              ) : (
                "Create user"
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
