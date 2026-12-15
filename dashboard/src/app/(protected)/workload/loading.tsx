import { PageSkeleton } from "@/components/shared/PageSkeleton";

export default function Loading() {
  return <PageSkeleton label="Loading workload" heights={[120, 240, 420]} title="Workload" />;
}
