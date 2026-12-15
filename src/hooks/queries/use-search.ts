import { useQuery } from "@tanstack/react-query";
import { getSearch } from "@/api/search";
import { queryKeys } from "@/api/query-keys";
import { MIN_QUERY } from "@/lib/search";

/** Nav search results for an already-debounced query; idle until it reaches MIN_QUERY characters. */
export function useSearch(query: string) {
  return useQuery({
    queryKey: queryKeys.search.results(query),
    queryFn: () => getSearch(query),
    enabled: query.length >= MIN_QUERY,
    staleTime: 30_000,
  });
}
