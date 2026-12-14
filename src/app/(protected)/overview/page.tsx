import { Suspense } from "react";
import { OverviewPage } from "@/components/overview/OverviewPage";
import { PageSkeleton } from "@/components/shared/PageSkeleton";

export default function AllStaffOverviewPage() {
  return (
    <Suspense fallback={<PageSkeleton label="Loading overview" heights={[420]} breadcrumb />}>
      <OverviewPage />
    </Suspense>
  );
}
