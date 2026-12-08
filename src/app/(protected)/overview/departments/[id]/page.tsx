import { Suspense } from "react";
import { OverviewPage } from "@/components/overview/OverviewPage";
import { LoadingState } from "@/components/shared/LoadingState";

export default async function DepartmentOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<LoadingState label="Loading overview..." />}>
      <OverviewPage departmentId={id} />
    </Suspense>
  );
}
