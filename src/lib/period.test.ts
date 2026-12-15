import { describe, expect, it, vi } from "vitest";

// These fixtures use real 2026 dates; holidays.test.ts covers the holiday rules.
vi.mock("./holidays", () => ({ HOLIDAYS: new Set<string>() }));

import {
  formatPeriod,
  isSelectable,
  lastFullWeek,
  latestPeriod,
  periodBounds,
  periodExpectedHours,
  periodFromParams,
  resolvePeriod,
  shiftPeriod,
} from "./period";

// Wednesday 8 April 2026. Newest complete day: Tue 7 Apr. Week: 30 Mar – 5 Apr. Month: March.
const bounds = periodBounds("2026-04-08");

describe("resolvePeriod", () => {
  it("covers the day, the Monday–Sunday week and the calendar month around a date", () => {
    expect(resolvePeriod("day", "2026-04-02")).toEqual({ mode: "day", from: "2026-04-02", to: "2026-04-02" });
    expect(resolvePeriod("week", "2026-04-02")).toEqual({ mode: "week", from: "2026-03-30", to: "2026-04-05" });
    expect(resolvePeriod("month", "2026-04-02")).toEqual({ mode: "month", from: "2026-04-01", to: "2026-04-30" });
    expect(resolvePeriod("month", "2026-02-10").to).toBe("2026-02-28");
  });
});

describe("shiftPeriod", () => {
  it("steps a week or month, and a day over the weekend", () => {
    expect(shiftPeriod(resolvePeriod("week", "2026-03-30"), -1).from).toBe("2026-03-23");
    expect(shiftPeriod(resolvePeriod("month", "2026-01-15"), -1).from).toBe("2025-12-01");
    expect(shiftPeriod(resolvePeriod("day", "2026-04-06"), -1).from).toBe("2026-04-03"); // Mon -> Fri
    expect(shiftPeriod(resolvePeriod("day", "2026-04-03"), 1).from).toBe("2026-04-06"); // Fri -> Mon
  });
});

describe("what can be picked", () => {
  it("allows only completed periods inside the lookback", () => {
    expect(isSelectable(resolvePeriod("day", "2026-04-07"), bounds)).toBe(true);
    expect(isSelectable(resolvePeriod("day", "2026-04-08"), bounds)).toBe(false); // today, not complete
    expect(isSelectable(resolvePeriod("day", "2026-04-04"), bounds)).toBe(false); // Saturday
    expect(isSelectable(resolvePeriod("week", "2026-03-30"), bounds)).toBe(true);
    expect(isSelectable(resolvePeriod("week", "2026-04-06"), bounds)).toBe(false); // still running
    expect(isSelectable(resolvePeriod("week", "2025-01-06"), bounds)).toBe(false); // older than the lookback
    expect(isSelectable(resolvePeriod("month", "2026-03-01"), bounds)).toBe(true);
    expect(isSelectable(resolvePeriod("month", "2026-04-01"), bounds)).toBe(false); // April isn't over
  });

  it("picks the newest complete period by default", () => {
    expect(latestPeriod("day", bounds).from).toBe("2026-04-07");
    expect(latestPeriod("week", bounds).from).toBe("2026-03-30");
    expect(latestPeriod("month", bounds).from).toBe("2026-03-01");
  });

  it("steps the default day back over a weekend", () => {
    expect(latestPeriod("day", periodBounds("2026-04-06")).from).toBe("2026-04-03"); // Monday: yesterday is Sunday
  });

  it("rejects a date that can't be picked and snaps a week to its Monday", () => {
    expect(periodFromParams("day", "2026-04-04", bounds)).toBeNull();
    expect(periodFromParams("week", "2026-03-26", bounds)?.from).toBe("2026-03-23");
    expect(periodFromParams("week", undefined, bounds)?.from).toBe("2026-03-30");
  });
});

describe("expected hours", () => {
  it("is 9h a day, 45h a week, and counts only working days in a month", () => {
    expect(periodExpectedHours(resolvePeriod("day", "2026-04-02"))).toBe(9);
    expect(periodExpectedHours(resolvePeriod("week", "2026-03-30"))).toBe(45);
    expect(periodExpectedHours(resolvePeriod("month", "2026-03-10"))).toBe(22 * 9); // March 2026: 22 weekdays
  });
});

describe("lastFullWeek", () => {
  it("is the period's own week when it is complete, otherwise the one before", () => {
    expect(lastFullWeek(resolvePeriod("day", "2026-03-25"), bounds)).toBe("2026-03-23");
    expect(lastFullWeek(resolvePeriod("day", "2026-04-07"), bounds)).toBe("2026-03-30"); // its own week is still running
    expect(lastFullWeek(resolvePeriod("month", "2026-03-01"), bounds)).toBe("2026-03-30"); // March ends inside that week
  });
});

describe("formatPeriod", () => {
  it("labels each mode", () => {
    expect(formatPeriod(resolvePeriod("week", "2026-03-30"))).toBe("Week 14 · 30 Mar – 5 Apr 2026");
    expect(formatPeriod(resolvePeriod("month", "2026-04-02"))).toBe("April 2026");
    expect(formatPeriod(resolvePeriod("day", "2026-04-02"))).toMatch(/^Thu,? 2 Apr 2026$/);
  });
});
