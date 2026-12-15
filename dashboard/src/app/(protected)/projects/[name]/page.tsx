import { Suspense } from "react";
import { ProjectDetailPage } from "@/components/projects/ProjectDetailPage";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { decodeProjectName } from "@/lib/project-detail";

export default async function ProjectDetailRoute({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;
  return (
    <Suspense fallback={<PageSkeleton label="Loading project" heights={[120, 240, 420]} breadcrumb />}>
      <ProjectDetailPage name={decodeProjectName(name)} />
    </Suspense>
  );
}
