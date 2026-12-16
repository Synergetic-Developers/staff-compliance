import { PAGE_TITLE } from "@/components/shared/page-title";
import { Skeleton } from "@/components/ui/skeleton";

interface PageSkeletonProps {
  label: string;
  /** One placeholder block per entry, each this many px tall, under the page heading. */
  heights: number[];
  /** Reserve a breadcrumb line above the title. */
  breadcrumb?: boolean;
  /** Show the title itself instead of a placeholder, when it is the same on every load. */
  title?: string;
}

/** Loading layout for a page with a heading, a filter pill and content blocks, as in the Risk frontend. */
export function PageSkeleton({ label, heights, breadcrumb, title }: PageSkeletonProps) {
  return (
    <div aria-busy="true" aria-label={label} className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        {breadcrumb && <Skeleton className="mb-3 h-5 w-56" />}
        <div className="flex flex-wrap items-end justify-between gap-3">
          {title ? <h1 className={PAGE_TITLE}>{title}</h1> : <Skeleton className="h-[37px] w-56" />}
          <Skeleton className="h-9 w-[260px] max-w-full rounded-full" />
        </div>
      </div>
      <div className="flex flex-col gap-8">
        {heights.map((height, i) => (
          <Skeleton key={i} className="rounded-xl" style={{ height }} />
        ))}
      </div>
    </div>
  );
}
