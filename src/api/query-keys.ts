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
    detail: (params: { week?: string; divisionId?: string; departmentId?: string }) =>
      ["overview", params] as const,
  },
} as const;
