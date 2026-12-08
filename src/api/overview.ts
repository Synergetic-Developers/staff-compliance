import { api } from "@/api/client";
import type { OverviewResponse } from "@/lib/overview";

export interface OverviewParams {
  week?: string;
  divisionId?: string;
  departmentId?: string;
}

export const getOverview = (params: OverviewParams) => {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value);
  }
  const qs = query.toString();
  return api<OverviewResponse>(`/overview${qs ? `?${qs}` : ""}`);
};
