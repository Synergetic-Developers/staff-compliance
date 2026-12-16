"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { API_URL } from "@/api/client";

// Every query that is computed from Kimai timesheets (first segment of its key in query-keys.ts).
const TIMESHEET_KEYS = ["overview", "dashboard", "workload", "projects", "staff"];
// Bursts of changes (a bulk import) become one refetch.
const DEBOUNCE_MS = 2000;

/**
 * Listens to /api/events and refetches the on-screen timesheet queries when Kimai data changes.
 * The stream is closed while the tab is hidden and the data is refreshed when it comes back.
 */
export function useRealtime() {
  const queryClient = useQueryClient();

  useEffect(() => {
    let source: EventSource | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let hasOpened = false;

    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        void queryClient.invalidateQueries({
          predicate: (query) => TIMESHEET_KEYS.includes(String(query.queryKey[0])),
        });
      }, DEBOUNCE_MS);
    };

    const open = () => {
      if (source) return;
      source = new EventSource(`${API_URL}/events`, { withCredentials: true });
      source.addEventListener("timesheet", refresh);
      // A reconnect (deploy, network blip, tab shown again) may have missed events.
      source.onopen = () => {
        if (hasOpened) refresh();
        hasOpened = true;
      };
    };

    const close = () => {
      source?.close();
      source = null;
    };

    const onVisibility = () => (document.visibilityState === "visible" ? open() : close());

    if (document.visibilityState === "visible") open();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      clearTimeout(timer);
      close();
    };
  }, [queryClient]);
}
