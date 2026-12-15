import { api, queryString } from "@/api/client";
import type { PeriodParams } from "@/lib/period";
import type { WorkloadResponse } from "@/lib/workload";

export const getWorkload = (params: PeriodParams) => api<WorkloadResponse>(`/workload${queryString({ ...params })}`);
