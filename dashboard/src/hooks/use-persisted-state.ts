"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * `useState` that survives leaving the page and coming back (the breadcrumb's Back button, the browser's
 * back, a link out and a link in). Kept per tab in sessionStorage, per page (the path) and per `name`,
 * so name it uniquely among the tables on one page, e.g. "staff:groupBy". Only for JSON-safe UI state.
 */
export function usePersistedState<T>(name: string, initial: T) {
  const key = `ui:${usePathname()}:${name}`;
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = sessionStorage.getItem(key);
      return saved === null ? initial : (JSON.parse(saved) as T);
    } catch {
      return initial; // no sessionStorage (server render, blocked) or unreadable: start fresh
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage full or blocked: the state just won't survive */
    }
  }, [key, value]);
  return [value, setValue] as const;
}
