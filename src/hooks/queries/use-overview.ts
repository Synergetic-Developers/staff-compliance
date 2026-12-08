import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getOverview, type OverviewParams } from "@/api/overview";
import { queryKeys } from "@/api/query-keys";

export function useOverview(params: OverviewParams) {
  return useQuery({
    queryKey: queryKeys.overview.detail(params),
    queryFn: () => getOverview(params),
    // Keep the table on screen while another week loads.
    placeholderData: keepPreviousData,
  });
}
