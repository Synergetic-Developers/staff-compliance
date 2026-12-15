import { Suspense } from "react";
import { OverviewPage } from "@/components/overview/OverviewPage";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { decodeProjectName } from "@/lib/project-detail";

export default async function DepartmentOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<PageSkeleton label="Loading overview" heights={[420]} breadcrumb />}>
      <OverviewPage departmentId={decodeProjectName(id)} />
    </Suspense>
  );
}
