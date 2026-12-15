import { describe, expect, it } from "vitest";
import { isSelectable, periodBounds, periodExpectedHours, resolvePeriod, shiftPeriod } from "./period";

const bounds = periodBounds("2026-04-15");

describe("holidays", () => {
  it("come off a week and a month, but not a holiday on a weekend", () => {
    expect(periodExpectedHours(resolvePeriod("week", "2026-03-30"))).toBe(45 - 9); // Good Friday
    expect(periodExpectedHours(resolvePeriod("month", "2026-04-10"))).toBe((22 - 2) * 9);
    expect(periodExpectedHours(resolvePeriod("month", "2026-12-10"))).toBe((23 - 1) * 9); // 12 and 26 Dec are Saturdays
  });

  it("make a day expect 0 hours and make it unpickable, and a day steps over it", () => {
    expect(periodExpectedHours(resolvePeriod("day", "2026-04-03"))).toBe(0);
    expect(isSelectable(resolvePeriod("day", "2026-04-03"), bounds)).toBe(false);
    expect(shiftPeriod(resolvePeriod("day", "2026-04-07"), -1).from).toBe("2026-04-02");
  });
});
