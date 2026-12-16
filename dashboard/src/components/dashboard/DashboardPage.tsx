"use client";

import { useEffect } from "react";
import { Users } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@/api/client";
import { BreakdownCard } from "@/components/dashboard/BreakdownCard";
import { OrgComplianceCard } from "@/components/dashboard/OrgComplianceCard";
import { TopProjectsCard } from "@/components/dashboard/TopProjectsCard";
import { TrendCard } from "@/components/dashboard/TrendCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { PAGE_TITLE } from "@/components/shared/page-title";
import { PeriodHeader } from "@/components/shared/PeriodHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboard } from "@/hooks/queries/use-dashboard";
import { usePeriodParams } from "@/hooks/use-period-params";
import { cn } from "@/lib/utils";

/** Same layout as the loaded page, so nothing jumps when the data arrives. */
export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard" className="flex flex-col gap-7 lg:min-h-[calc(100dvh-184px)]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className={PAGE_TITLE}>Overview</h1>
        <Skeleton className="h-9 w-[260px] max-w-full rounded-full" />
      </div>
      <div className="flex flex-1 flex-col">
        <div className="grid grid-cols-1 gap-6 lg:flex-[2_1_240px] lg:grid-cols-[420fr_756fr]">
          <Skeleton className="min-h-[240px] rounded-xl" />
          <Skeleton className="min-h-[240px] rounded-xl" />
        </div>
        <div className="mt-12 grid grid-cols-1 gap-6 lg:flex-none lg:grid-cols-[712fr_464fr]">
          <Skeleton className="min-h-[410px] rounded-xl" />
          <Skeleton className="min-h-[410px] rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { params } = usePeriodParams();
  const { data, isPending, isPlaceholderData, isRefetchError, error, refetch } = useDashboard(params);

  // A failed background refresh leaves the old numbers on screen, so say so.
  useEffect(() => {
    if (isRefetchError) toast.error("Couldn't refresh the dashboard", { description: error?.message });
  }, [isRefetchError, error]);

  if (isPending) return <DashboardSkeleton />;

  if (!data) {
    const message =
      error instanceof ApiError && [403, 404].includes(error.status)
        ? error.message
        : "We couldn't load the dashboard.";
    return (
      <EmptyState
        icon={Users}
        title="Dashboard unavailable"
        description={message}
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-7 lg:min-h-[calc(100dvh-184px)]">
      <PeriodHeader title="Overview" period={data.period} bounds={data.bounds} />

      <div className={cn("flex flex-1 flex-col transition-opacity", isPlaceholderData && "opacity-60")}>
        <div className="grid grid-cols-1 gap-6 lg:flex-[2_1_240px] lg:grid-cols-[420fr_756fr]">
          <OrgComplianceCard data={data} />
          <TrendCard trend={data.trend} mode={data.period.mode} />
        </div>

        <div className="mt-12 grid grid-cols-1 gap-10 lg:flex-none lg:grid-cols-[minmax(0,712fr)_1px_minmax(0,464fr)] lg:gap-3">
          <BreakdownCard divisions={data.divisions} departments={data.departments} />
          <div aria-hidden className="hidden bg-line lg:block" />
          <TopProjectsCard projects={data.projects} />
        </div>
      </div>
    </div>
  );
}
