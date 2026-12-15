import { useQuery } from "@tanstack/react-query";
import { getDepartments, getDivisions } from "@/api/org";
import { queryKeys } from "@/api/query-keys";

/** Divisions and departments (Kimai teams), for the nav menus. */
export function useOrgUnits() {
  const divisions = useQuery({ queryKey: queryKeys.divisions.all, queryFn: getDivisions });
  const departments = useQuery({ queryKey: queryKeys.departments.all, queryFn: getDepartments });
  return { divisions: divisions.data ?? [], departments: departments.data ?? [] };
}
