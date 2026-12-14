import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getProjects } from "@/api/projects";
import { queryKeys } from "@/api/query-keys";
import type { PeriodParams } from "@/lib/period";

export function useProjects(params: PeriodParams) {
  return useQuery({
    queryKey: queryKeys.projects.detail(params),
    queryFn: () => getProjects(params),
    // Keep the table on screen while another period loads.
    placeholderData: keepPreviousData,
  });
}
