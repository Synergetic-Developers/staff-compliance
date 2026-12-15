import { api } from "@/api/client";
import type { SearchResponse } from "@/lib/search";

export const getSearch = (q: string) => api<SearchResponse>(`/search?q=${encodeURIComponent(q)}`);
