import { PageSkeleton } from "@/components/shared/PageSkeleton";

/** Fallback for every protected page that has no loading state of its own (Admin). */
export default function Loading() {
  return <PageSkeleton label="Loading" heights={[360, 320]} />;
}
