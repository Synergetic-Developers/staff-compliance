import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/api/query-keys";
import { getStaffMember } from "@/api/staff";
import type { PeriodParams } from "@/lib/period";

export function useStaffMember(id: number, params: PeriodParams) {
  return useQuery({
    queryKey: queryKeys.staff.item(id, params),
    queryFn: () => getStaffMember(id, params),
    // Keep the page on screen while another period loads.
    placeholderData: keepPreviousData,
  });
}
