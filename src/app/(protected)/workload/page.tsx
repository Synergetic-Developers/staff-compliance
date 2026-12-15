import { Suspense } from "react";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { WorkloadPage } from "@/components/workload/WorkloadPage";

export default function WorkloadRoute() {
  return (
    <Suspense fallback={<PageSkeleton label="Loading workload" heights={[120, 240, 420]} title="Workload" />}>
      <WorkloadPage />
    </Suspense>
  );
}
