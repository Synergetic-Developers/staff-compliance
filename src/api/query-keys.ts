import type { OverviewParams } from "@/api/overview";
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
    detail: (params: PeriodParams) => ["projects", params] as const,
    item: (name: string, params: PeriodParams) => ["projects", name, params] as const,
  },
  dashboard: {
    detail: (params: PeriodParams) => ["dashboard", params] as const,
  },
} as const;
