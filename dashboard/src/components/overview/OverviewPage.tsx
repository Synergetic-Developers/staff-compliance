"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Users } from "lucide-react";
import { ApiError } from "@/api/client";
import { Building, Layers, UsersLarge, UsersSmall } from "@/components/icons/figma";
import { ComplianceSparkline } from "@/components/overview/ComplianceSparkline";
import { ComplianceSummary } from "@/components/overview/ComplianceSummary";
import { DepartmentChart } from "@/components/overview/DepartmentChart";
import { DivisionProjects } from "@/components/overview/DivisionProjects";
import { SectionTitle } from "@/components/overview/SectionTitle";
import { StaffTable } from "@/components/overview/StaffTable";
import { type Crumb } from "@/components/shared/Breadcrumb";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { PeriodHeader } from "@/components/shared/PeriodHeader";
import { Button } from "@/components/ui/button";
import { useOverview } from "@/hooks/queries/use-overview";
import { useOrgUnits } from "@/hooks/queries/use-org-units";
import { usePeriodParams } from "@/hooks/use-period-params";
import type { OverviewScope } from "@/lib/overview";
import { periodExpectedHours } from "@/lib/period";

interface OverviewPageProps {
  divisionId?: string;
  departmentId?: string;
}

function describe(
  scope: OverviewScope,
  switcher: Crumb["switcher"],
): { title: string; icon: typeof Building; crumbs: Crumb[] } {
  const dashboard: Crumb = { label: "Dashboard", href: "/dashboard" };
  switch (scope.kind) {
    case "division": {
      const title = `${scope.name} Division`;
      return { title, icon: Building, crumbs: [dashboard, { label: title, switcher }] };
    }
    case "department": {
      const title = `${scope.name} Department`;
      const parent: Crumb[] = scope.divisionId
        ? [{ label: `${scope.divisionName} Division`, href: `/overview/divisions/${encodeURIComponent(scope.divisionId)}` }]
        : [];
      return { title, icon: Layers, crumbs: [dashboard, ...parent, { label: title, switcher }] };
    }
    default:
      return { title: "All staff", icon: UsersLarge, crumbs: [dashboard, { label: "All staff" }] };
  }
}

export function OverviewPage({ divisionId, departmentId }: OverviewPageProps) {
  const router = useRouter();
  const query = useSearchParams().toString();
  const { params } = usePeriodParams();
  const { divisions, departments } = useOrgUnits();
  const { data, isPending, isPlaceholderData, error, refetch } = useOverview({
    ...params,
    divisionId,
    departmentId,
  });

  if (isPending) return <PageSkeleton label="Loading overview" heights={[420]} breadcrumb />;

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

  // Switching to a sibling keeps the selected period.
  const isDivision = data.scope.kind === "division";
  const base = isDivision ? "/overview/divisions" : "/overview/departments";
  const switcher: Crumb["switcher"] =
    data.scope.kind === "all"
      ? undefined
      : {
          items: isDivision ? divisions : departments,
          selectedId: data.scope.id,
          onSelect: (id) => router.push(`${base}/${encodeURIComponent(id)}${query ? `?${query}` : ""}`),
        };

  const { title, icon: Icon, crumbs } = describe(data.scope, switcher);
  const table = (
    <StaffTable
      key={data.scope.kind}
      staff={data.staff}
      expectedHours={periodExpectedHours(data.period)}
      showDivision={data.scope.kind !== "division"}
      showStreak={data.period.mode === "week"}
    />
  );

  return (
    <div className="flex flex-col gap-7">
      <PeriodHeader
        title={title}
        icon={<Icon />}
        crumbs={crumbs}
        period={data.period}
        bounds={data.bounds}
      />

      <div className={`transition-opacity ${isPlaceholderData ? "opacity-60" : ""}`}>
        {data.scope.kind === "division" && (
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[360px_minmax(0,1fr)]">
            <div className="space-y-[38px]">
              <ComplianceSummary
                label="Division compliance"
                value={data.compliance}
                previous={data.previousCompliance}
                mode={data.period.mode}
              />
              {data.departments.length > 0 && <DepartmentChart departments={data.departments} />}
              {data.trend.length > 0 && <ComplianceSparkline trend={data.trend} mode={data.period.mode} />}
            </div>
            <div className="space-y-[38px]">
              <section className="space-y-[13px]">
                <SectionTitle icon={UsersSmall}>Staff</SectionTitle>
                {table}
              </section>
              <DivisionProjects divisionId={data.scope.id} />
            </div>
          </div>
        )}

        {data.scope.kind === "department" && (
          <div className="space-y-5">
            <div className="grid w-full grid-cols-1 gap-x-16 gap-y-4 sm:w-fit sm:grid-cols-2">
              <ComplianceSummary
                label="Department compliance"
                value={data.compliance}
                previous={data.previousCompliance}
                mode={data.period.mode}
              />
              {data.trend.length > 0 && (
                <ComplianceSparkline trend={data.trend} mode={data.period.mode} plotClassName="h-11" />
              )}
            </div>
            {table}
          </div>
        )}

        {data.scope.kind === "all" && table}
      </div>
    </div>
  );
}
