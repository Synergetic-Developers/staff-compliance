import { Suspense } from "react";
import { ProjectsPage } from "@/components/projects/ProjectsPage";
import { PageSkeleton } from "@/components/shared/PageSkeleton";

export default function ProjectsRoute() {
  return (
    <Suspense fallback={<PageSkeleton label="Loading projects" heights={[120, 420]} />}>
      <ProjectsPage />
    </Suspense>
  );
}
