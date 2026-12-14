// Server-side validation of the `mode` and `date` query fields shared by the Overview, Dashboard
// and Projects endpoints. Kept apart from period.ts so the client bundle doesn't carry zod for it.

import { z } from "zod";
import { periodBounds, periodFromParams, type Period, type PeriodBounds } from "./period";

export const periodQueryShape = {
  mode: z.enum(["day", "week", "month"]).default("month"),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((date) => !Number.isNaN(Date.parse(date)), "Invalid date")
    .optional(),
};

/** The requested period and the picker's limits, or null when that period can't be picked. */
export function requestPeriod(query: {
  mode: Period["mode"];
  date?: string;
}): { period: Period; bounds: PeriodBounds } | null {
  const bounds = periodBounds(new Date().toISOString().slice(0, 10));
  const period = periodFromParams(query.mode, query.date, bounds);
  return period && { period, bounds };
}
