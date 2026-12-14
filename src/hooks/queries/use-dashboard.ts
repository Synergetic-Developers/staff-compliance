import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getDashboard } from "@/api/dashboard";
import { queryKeys } from "@/api/query-keys";
import type { PeriodParams } from "@/lib/period";

export function useDashboard(params: PeriodParams) {
  return useQuery({
    queryKey: queryKeys.dashboard.detail(params),
    queryFn: () => getDashboard(params),
    // Keep the cards on screen while another period loads.
    placeholderData: keepPreviousData,
  });
}
