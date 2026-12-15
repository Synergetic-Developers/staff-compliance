import { describe, expect, it } from "vitest";
import { addMonths, monthGrid } from "./month-grid";

describe("addMonths", () => {
  it("rolls over year boundaries in both directions", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(addMonths("2026-04", 0)).toBe("2026-04");
  });
});

describe("monthGrid", () => {
  const grid = monthGrid("2026-04"); // 1 Apr is a Wednesday, 30 Apr a Thursday

  it("starts on the Monday on or before the 1st and ends on the week holding the last day", () => {
    expect(grid.map((w) => w.monday)).toEqual([
      "2026-03-30",
      "2026-04-06",
      "2026-04-13",
      "2026-04-20",
      "2026-04-27",
    ]);
  });

  it("lists seven days per week, spill-over days included", () => {
    expect(grid.every((w) => w.days.length === 7)).toBe(true);
    expect(grid[0].days[0]).toBe("2026-03-30");
    expect(grid[4].days[6]).toBe("2026-05-03");
  });
});
