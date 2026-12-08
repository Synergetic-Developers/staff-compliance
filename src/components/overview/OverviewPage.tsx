"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Users } from "lucide-react";
import { ApiError } from "@/api/client";
import { Building, Layers, UsersLarge, UsersSmall } from "@/components/icons/figma";
import { ComplianceSummary } from "@/components/overview/ComplianceSummary";
import { DepartmentChart } from "@/components/overview/DepartmentChart";
import { SectionTitle } from "@/components/overview/SectionTitle";
import { StaffTable } from "@/components/overview/StaffTable";
import { WeekPicker } from "@/components/overview/WeekPicker";
import { Breadcrumb, type Crumb } from "@/components/shared/Breadcrumb";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { Button } from "@/components/ui/button";
import { useOverview } from "@/hooks/queries/use-overview";
import type { OverviewScope } from "@/lib/overview";

interface OverviewPageProps {
  divisionId?: string;
  departmentId?: string;
}

function describe(scope: OverviewScope): { title: string; icon: typeof Building; crumbs: Crumb[] } {
  const dashboard: Crumb = { label: "Dashboard", href: "/dashboard" };
  switch (scope.kind) {
    case "division": {
      const title = `${scope.name} Division`;
      return { title, icon: Building, crumbs: [dashboard, { label: title }] };
    }
    case "department": {
      const title = `${scope.name} Department`;
      const parent: Crumb[] = scope.divisionId
        ? [{ label: `${scope.divisionName} Division`, href: `/overview/divisions/${scope.divisionId}` }]
        : [];
      return { title, icon: Layers, crumbs: [dashboard, ...parent, { label: title }] };
    }
    default:
      return { title: "All staff", icon: UsersLarge, crumbs: [dashboard, { label: "All staff" }] };
  }
}

export function OverviewPage({ divisionId, departmentId }: OverviewPageProps) {
  const router = useRouter();
  const pathname = usePathname();
  const week = useSearchParams().get("week") ?? undefined;
  const { data, isPending, isPlaceholderData, error, refetch } = useOverview({
    week,
    divisionId,
    departmentId,
  });

  if (isPending) return <LoadingState label="Loading overview..." />;

  if (!data) {
    const message =
      error instanceof ApiError && [403, 404].includes(error.status)
        ? error.message
        : "We couldn't load the overview.";
    return (
      <EmptyState
        icon={Users}
        title="Overview unavailable"
        description={message}
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        }
      />
    );
  }

  const { title, icon: Icon, crumbs } = describe(data.scope);
  const table = (
    <StaffTable key={data.scope.kind} staff={data.staff} showDivision={data.scope.kind !== "division"} />
  );

  return (
    <div>
      <Breadcrumb items={crumbs} />

      <div className="mt-[38px] flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-center gap-3 text-[32px] font-semibold leading-[42px] tracking-[-0.96px] text-ink">
          <span className="flex size-8 shrink-0 items-center justify-center text-title-icon">
            <Icon />
          </span>
          {title}
        </h1>
        <WeekPicker
          value={data.week}
          weeks={data.weeks}
          onChange={(w) => router.replace(`${pathname}?week=${w}`)}
        />
      </div>

      <div
        className={`${data.scope.kind === "all" ? "mt-[39px]" : "mt-[42px]"} transition-opacity ${isPlaceholderData ? "opacity-60" : ""}`}
      >
        {data.scope.kind === "division" && (
          <div className="grid gap-12 lg:grid-cols-[360px_minmax(0,1fr)]">
            <div className="space-y-[38px]">
              <ComplianceSummary
                label="Division compliance"
                value={data.compliance}
                previous={data.previousCompliance}
              />
              {data.departments.length > 0 && <DepartmentChart departments={data.departments} />}
            </div>
            <section className="space-y-[13px]">
              <SectionTitle icon={UsersSmall}>Staff</SectionTitle>
              {table}
            </section>
          </div>
        )}

        {data.scope.kind === "department" && (
          <div className="space-y-5">
            <ComplianceSummary
              label="Department compliance"
              value={data.compliance}
              previous={data.previousCompliance}
            />
            {table}
          </div>
        )}

        {data.scope.kind === "all" && table}
      </div>
    </div>
  );
}
