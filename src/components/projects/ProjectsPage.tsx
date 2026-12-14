"use client";

import { Users } from "lucide-react";
import { ApiError } from "@/api/client";
import { Folder } from "@/components/icons/figma";
import { ProjectsSummary } from "@/components/projects/ProjectsSummary";
import { ProjectsTable } from "@/components/projects/ProjectsTable";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { PeriodHeader } from "@/components/shared/PeriodHeader";
import { Button } from "@/components/ui/button";
import { useProjects } from "@/hooks/queries/use-projects";
import { usePeriodParams } from "@/hooks/use-period-params";

export function ProjectsPage() {
  const { params } = usePeriodParams();
  const { data, isPending, isPlaceholderData, error, refetch } = useProjects(params);

  if (isPending) return <PageSkeleton label="Loading projects" heights={[120, 420]} />;

  if (!data) {
    const message =
      error instanceof ApiError && [403, 404].includes(error.status)
        ? error.message
        : "We couldn't load the projects.";
    return (
      <EmptyState
        icon={Users}
        title="Projects unavailable"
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
    <div className="flex flex-col gap-7">
      <PeriodHeader
        title="Projects"
        icon={<Folder />}
        period={data.period}
        bounds={data.bounds}
      />

      <div className={`space-y-8 transition-opacity ${isPlaceholderData ? "opacity-60" : ""}`}>
        <ProjectsSummary summary={data.summary} period={data.period} />
        <ProjectsTable projects={data.projects} />
      </div>
    </div>
  );
}
