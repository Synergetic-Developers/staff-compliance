import { api, queryString } from "@/api/client";
import type { PeriodParams } from "@/lib/period";
import type { StaffDetailResponse } from "@/lib/staff-detail";

export const getStaffMember = (id: number, params: PeriodParams) =>
  api<StaffDetailResponse>(`/staff/${id}${queryString({ ...params })}`);
