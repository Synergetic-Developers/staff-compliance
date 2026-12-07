"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { RoleGate } from "@/components/auth/RoleGate";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useSession } from "@/lib/auth-client";
import { parseRoleList, ROLE_LABELS } from "@/lib/roles";

export default function DashboardPage() {
  const { data: session } = useSession();
  const roles = session?.user.roles?.length
    ? session.user.roles
    : parseRoleList(session?.user.role);
  const roleLabel =
    roles.length > 0
      ? roles.map((role) => ROLE_LABELS[role]).join(", ")
      : "Unassigned";
  const divisions = session?.user.divisions ?? [];
  const departments = session?.user.departments ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Overview of staff compliance status and account session."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Signed-in user</CardTitle>
            <CardDescription>
              Authenticated via Better Auth httpOnly session cookie
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <span className="font-medium text-muted-foreground">Name: </span>
              <span>{session?.user.name}</span>
            </div>
            <div>
              <span className="font-medium text-muted-foreground">Email: </span>
              <span>{session?.user.email}</span>
            </div>
            <div>
              <span className="font-medium text-muted-foreground">Roles: </span>
              <span>{roleLabel}</span>
            </div>
            {divisions.length > 0 && (
              <div>
                <span className="font-medium text-muted-foreground">
                  Divisions:{" "}
                </span>
                <span>{divisions.map((d) => d.name).join(", ")}</span>
              </div>
            )}
            {departments.length > 0 && (
              <div>
                <span className="font-medium text-muted-foreground">
                  Departments:{" "}
                </span>
                <span>{departments.map((d) => d.name).join(", ")}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <RoleGate
          roles={["admin"]}
          fallback={
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Compliance scope</CardTitle>
                <CardDescription>
                  Role-based visibility for your organizational unit.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <EmptyState
                  icon={ShieldCheck}
                  title="Ready for compliance modules"
                  description="Your session and organizational scope are active."
                  className="py-6"
                />
              </CardContent>
            </Card>
          }
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Administrator controls</CardTitle>
              <CardDescription>
                Manage users, divisions, departments, and forced password resets.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <p>
                Create staff accounts, assign one or more roles with division or
                department scopes, and enforce password resets on next sign-in.
              </p>
              <Button asChild size="sm">
                <Link href="/admin/users">Manage users &amp; org</Link>
              </Button>
            </CardContent>
          </Card>
        </RoleGate>
      </div>
    </div>
  );
}
