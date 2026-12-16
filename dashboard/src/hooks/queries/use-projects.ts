import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getProjects, type ProjectsParams } from "@/api/projects";
import { queryKeys } from "@/api/query-keys";

export function useProjects(params: ProjectsParams) {
  return useQuery({
    queryKey: queryKeys.projects.detail(params),
    queryFn: () => getProjects(params),
    // Keep the table on screen while another period loads.
    placeholderData: keepPreviousData,
  });
}
