import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/api/query-keys";
import { getWorkload } from "@/api/workload";
import type { PeriodParams } from "@/lib/period";

export function useWorkload(params: PeriodParams) {
  return useQuery({
    queryKey: queryKeys.workload.detail(params),
    queryFn: () => getWorkload(params),
    // Keep the page on screen while another period loads.
    placeholderData: keepPreviousData,
  });
}
