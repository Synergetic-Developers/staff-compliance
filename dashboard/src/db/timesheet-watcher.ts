import { createWatcher } from "@/lib/realtime";
import { fetchTimesheetFingerprint } from "./kimai";

const globalForWatcher = globalThis as unknown as {
  timesheetWatcher?: ReturnType<typeof createWatcher>;
};

/** One poller per server process, shared by every open /api/events stream. */
export const timesheetWatcher =
  globalForWatcher.timesheetWatcher ??
  createWatcher(fetchTimesheetFingerprint, Number(process.env.REALTIME_POLL_MS) || 5000);

globalForWatcher.timesheetWatcher = timesheetWatcher;
