"use client";

import { FolderOutline } from "@/components/icons/figma";
import { SectionTitle } from "@/components/overview/SectionTitle";
import { ProjectsTable } from "@/components/projects/ProjectsTable";
import { LoadingState } from "@/components/shared/LoadingState";
import { useProjects } from "@/hooks/queries/use-projects";
import { usePeriodParams } from "@/hooks/use-period-params";

/** Projects this division's people logged hours on in the selected period. */
export function DivisionProjects({ divisionId }: { divisionId: string }) {
  const { params } = usePeriodParams();
  const { data, isPending, isPlaceholderData, refetch } = useProjects({ ...params, divisionId });

  return (
    <section className="space-y-[13px]">
      <SectionTitle icon={FolderOutline}>Projects</SectionTitle>
      {isPending ? (
        <LoadingState label="Loading projects" />
      ) : data ? (
        <div className={`transition-opacity ${isPlaceholderData ? "opacity-60" : ""}`}>
          <ProjectsTable projects={data.projects} showLead={false} />
        </div>
      ) : (
        <p className="text-[13px] text-body">
          We couldn&apos;t load the projects.{" "}
          <button type="button" onClick={() => refetch()} className="underline">
            Try again
          </button>
        </p>
      )}
    </section>
  );
}
