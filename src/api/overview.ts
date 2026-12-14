import { api, queryString } from "@/api/client";
import type { OverviewResponse } from "@/lib/overview";
import type { PeriodParams } from "@/lib/period";

export interface OverviewParams extends PeriodParams {
  divisionId?: string;
  departmentId?: string;
}

export const getOverview = (params: OverviewParams) =>
  api<OverviewResponse>(`/overview${queryString({ ...params })}`);
