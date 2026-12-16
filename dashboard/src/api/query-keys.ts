import type { OverviewParams } from "@/api/overview";
import type { ProjectsParams } from "@/api/projects";
import type { PeriodParams } from "@/lib/period";

export const queryKeys = {
  auth: {
    session: ["auth", "session"] as const,
  },
  health: {
    check: ["health", "check"] as const,
  },
  divisions: {
    all: ["divisions"] as const,
  },
  departments: {
    all: ["departments"] as const,
  },
  users: {
    all: ["users"] as const,
  },
  overview: {
    detail: (params: OverviewParams) => ["overview", params] as const,
  },
  projects: {
    detail: (params: ProjectsParams) => ["projects", params] as const,
    item: (name: string, params: PeriodParams) => ["projects", name, params] as const,
  },
  staff: {
    item: (id: number, params: PeriodParams) => ["staff", id, params] as const,
  },
  dashboard: {
    detail: (params: PeriodParams) => ["dashboard", params] as const,
  },
  workload: {
    detail: (params: PeriodParams) => ["workload", params] as const,
  },
  search: {
    results: (q: string) => ["search", q] as const,
  },
} as const;
