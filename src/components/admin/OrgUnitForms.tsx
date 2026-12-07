"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  createDepartment,
  createDivision,
  type Division,
} from "@/api/org";
import { queryKeys } from "@/api/query-keys";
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
import {
  createDepartmentSchema,
  createDivisionSchema,
  type CreateDepartmentInput,
  type CreateDivisionInput,
} from "@/schemas/org";

interface OrgUnitFormsProps {
  divisions: Division[];
}

export function OrgUnitForms({ divisions }: OrgUnitFormsProps) {
  const queryClient = useQueryClient();

  const divisionForm = useForm<CreateDivisionInput>({
    resolver: zodResolver(createDivisionSchema),
    defaultValues: { name: "", code: "", description: "" },
  });

  const departmentForm = useForm<CreateDepartmentInput>({
    resolver: zodResolver(createDepartmentSchema),
    defaultValues: { name: "", divisionId: null, description: "" },
  });

  const { mutate: submitDivision, isPending: isCreatingDivision } = useMutation(
    {
      mutationFn: createDivision,
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.divisions.all });
        divisionForm.reset();
        toast.success("Division created");
      },
      onError: (err) => {
        toast.error(
          err instanceof Error ? err.message : "Failed to create division",
        );
      },
    },
  );

  const { mutate: submitDepartment, isPending: isCreatingDepartment } =
    useMutation({
      mutationFn: createDepartment,
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.departments.all });
        departmentForm.reset();
        toast.success("Department created");
      },
      onError: (err) => {
        toast.error(
          err instanceof Error ? err.message : "Failed to create department",
        );
      },
    });

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Add division</CardTitle>
          <CardDescription>
            Divisions are used to scope Division Lead accounts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={divisionForm.handleSubmit((values) =>
              submitDivision(values),
            )}
            className="space-y-4"
            noValidate
          >
            <FormField
              label="Division name"
              htmlFor="division-name"
              error={divisionForm.formState.errors.name?.message}
            >
              <Input
                id="division-name"
                placeholder="Operations"
                {...divisionForm.register("name")}
              />
            </FormField>

            <FormField
              label="Code (optional)"
              htmlFor="division-code"
              error={divisionForm.formState.errors.code?.message}
            >
              <Input
                id="division-code"
                placeholder="OPS"
                {...divisionForm.register("code")}
              />
            </FormField>

            <Button
              type="submit"
              size="sm"
              disabled={isCreatingDivision}
              className="w-full"
            >
              {isCreatingDivision ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                "Create division"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Add department</CardTitle>
          <CardDescription>
            Departments are used to scope Department Lead accounts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={departmentForm.handleSubmit((values) =>
              submitDepartment({
                ...values,
                divisionId: values.divisionId || null,
              }),
            )}
            className="space-y-4"
            noValidate
          >
            <FormField
              label="Department name"
              htmlFor="department-name"
              error={departmentForm.formState.errors.name?.message}
            >
              <Input
                id="department-name"
                placeholder="Risk & Compliance"
                {...departmentForm.register("name")}
              />
            </FormField>

            <FormField
              label="Parent division (optional)"
              htmlFor="department-division"
              error={departmentForm.formState.errors.divisionId?.message}
            >
              <select
                id="department-division"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                {...departmentForm.register("divisionId", {
                  setValueAs: (val: string) => (val === "" ? null : val),
                })}
              >
                <option value="">None</option>
                {divisions.map((division) => (
                  <option key={division.id} value={division.id}>
                    {division.name}
                  </option>
                ))}
              </select>
            </FormField>

            <Button
              type="submit"
              size="sm"
              disabled={isCreatingDepartment}
              className="w-full"
            >
              {isCreatingDepartment ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                "Create department"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
