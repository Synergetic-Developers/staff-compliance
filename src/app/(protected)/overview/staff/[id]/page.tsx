import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { StaffDetailPage } from "@/components/staff/StaffDetailPage";

export default async function StaffDetailRoute({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return (
    <Suspense fallback={<PageSkeleton label="Loading staff member" heights={[120, 240, 420]} breadcrumb />}>
      <StaffDetailPage id={id} />
    </Suspense>
  );
}
