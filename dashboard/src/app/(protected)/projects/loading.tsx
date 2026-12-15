import { PageSkeleton } from "@/components/shared/PageSkeleton";

export default function Loading() {
  return <PageSkeleton label="Loading projects" heights={[120, 420]} />;
}
