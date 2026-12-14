import { api, queryString } from "@/api/client";
import type { DashboardResponse } from "@/lib/dashboard";
import type { PeriodParams } from "@/lib/period";

export const getDashboard = (params: PeriodParams) =>
  api<DashboardResponse>(`/dashboard${queryString({ ...params })}`);
