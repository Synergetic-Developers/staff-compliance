import { PageSkeleton } from "@/components/shared/PageSkeleton";

/** Also covers the division and department pages below it. */
export default function Loading() {
  return <PageSkeleton label="Loading overview" heights={[420]} breadcrumb />;
}
