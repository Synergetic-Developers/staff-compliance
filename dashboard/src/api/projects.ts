import { api, queryString } from "@/api/client";
import type { PeriodParams } from "@/lib/period";
import type { ProjectDetailResponse } from "@/lib/project-detail";
import type { ProjectsResponse } from "@/lib/projects";

export interface ProjectsParams extends PeriodParams {
  /** Limit the list to this division's people. */
  divisionId?: string;
}

export const getProjects = (params: ProjectsParams) =>
  api<ProjectsResponse>(`/projects${queryString({ ...params })}`);

export const getProject = (name: string, params: PeriodParams) =>
  api<ProjectDetailResponse>(`/projects/${encodeURIComponent(name)}${queryString({ ...params })}`);
