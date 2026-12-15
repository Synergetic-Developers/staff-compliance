import { api, queryString } from "@/api/client";
import type { PeriodParams } from "@/lib/period";
import type { ProjectDetailResponse } from "@/lib/project-detail";
import type { ProjectsResponse } from "@/lib/projects";

export const getProjects = (params: PeriodParams) =>
  api<ProjectsResponse>(`/projects${queryString({ ...params })}`);

export const getProject = (name: string, params: PeriodParams) =>
  api<ProjectDetailResponse>(`/projects/${encodeURIComponent(name)}${queryString({ ...params })}`);
