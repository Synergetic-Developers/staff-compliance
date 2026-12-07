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
} as const;
