import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getProject } from "@/api/projects";
import { queryKeys } from "@/api/query-keys";
import type { PeriodParams } from "@/lib/period";

export function useProject(name: string, params: PeriodParams) {
  return useQuery({
    queryKey: queryKeys.projects.item(name, params),
    queryFn: () => getProject(name, params),
    // Keep the page on screen while another period loads.
    placeholderData: keepPreviousData,
  });
}
