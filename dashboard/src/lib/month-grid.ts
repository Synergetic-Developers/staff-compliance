// Calendar maths for the period filter. Dates are "YYYY-MM-DD" strings, maths done in UTC.

import { addWeeks, mondayOf } from "./overview";

const DAY_MS = 86_400_000;

/** "2026-04" moved by `n` months. */
export function addMonths(month: string, n: number): string {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1 + n, 1)).toISOString().slice(0, 7);
}

export interface MonthWeek {
  monday: string;
  days: string[]; // Monday to Sunday, including the spill-over days from the neighbouring months
}

/** Monday-first weeks that cover a month ("2026-04"). */
export function monthGrid(month: string): MonthWeek[] {
  const end = `${addMonths(month, 1)}-01`;
  const rows: MonthWeek[] = [];
  for (let monday = mondayOf(`${month}-01`); monday < end; monday = addWeeks(monday, 1)) {
    const start = Date.parse(`${monday}T00:00:00Z`);
    rows.push({
      monday,
      days: Array.from({ length: 7 }, (_, i) => new Date(start + i * DAY_MS).toISOString().slice(0, 10)),
    });
  }
  return rows;
}
