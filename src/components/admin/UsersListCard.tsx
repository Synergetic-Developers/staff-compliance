"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Users } from "lucide-react";
import { toast } from "sonner";
import { queryKeys } from "@/api/query-keys";
import { toggleForcePasswordReset, type AdminUserItem } from "@/api/users";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ROLE_LABELS } from "@/lib/roles";

interface UsersListCardProps {
  users: AdminUserItem[];
}

export function UsersListCard({ users }: UsersListCardProps) {
  const queryClient = useQueryClient();

  const { mutate: toggleReset, isPending } = useMutation({
    mutationFn: ({ id, value }: { id: string; value: boolean }) =>
      toggleForcePasswordReset(id, value),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      toast.success("Password reset requirement updated");
    },
    onError: (err) => {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to update password reset requirement",
      );
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Users</CardTitle>
        <CardDescription>
          Staff accounts, assigned roles, organizational scopes, and forced
          password reset flags.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {users.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No users found"
            description="Create a user above to assign roles and organizational units."
          />
        ) : (
          <div className="divide-y">
            {users.map((user) => {
              const roleSummary =
                user.roles.length > 0
                  ? user.roles.map((r) => ROLE_LABELS[r] ?? r).join(", ")
                  : "Unassigned";

              const scopeParts = [
                user.divisions.length > 0
                  ? `Divisions: ${user.divisions.map((d) => d.name).join(", ")}`
                  : null,
                user.departments.length > 0
                  ? `Departments: ${user.departments.map((d) => d.name).join(", ")}`
                  : null,
              ].filter(Boolean);

              const scopeLabel =
                scopeParts.length > 0
                  ? scopeParts.join(" · ")
                  : "Global scope";

              return (
                <div
                  key={user.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="font-medium text-foreground">
                      {user.name}{" "}
                      <span className="text-sm font-normal text-muted-foreground">
                        ({user.email})
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {roleSummary} · {scopeLabel} · {user.status}
                      {user.mustResetPassword
                        ? " · Password reset required"
                        : ""}
                    </div>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={user.mustResetPassword ? "secondary" : "outline"}
                    disabled={isPending}
                    onClick={() =>
                      toggleReset({
                        id: user.id,
                        value: !user.mustResetPassword,
                      })
                    }
                  >
                    <KeyRound className="h-4 w-4" />
                    <span>
                      {user.mustResetPassword
                        ? "Clear force reset"
                        : "Force password reset"}
                    </span>
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
