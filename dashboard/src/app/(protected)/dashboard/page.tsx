import { Suspense } from "react";
import { DashboardPage, DashboardSkeleton } from "@/components/dashboard/DashboardPage";

export default function DashboardRoute() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardPage />
    </Suspense>
  );
}
