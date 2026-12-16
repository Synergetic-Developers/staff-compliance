"use client";

import { useRealtime } from "@/hooks/use-realtime";

/** Mounts the realtime stream for the signed-in area. Renders nothing. */
export function RealtimeSync() {
  useRealtime();
  return null;
}
