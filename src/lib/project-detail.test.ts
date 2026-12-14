import { describe, expect, it } from "vitest";
import type { Period } from "./period";
import {
  buildByDay,
  buildByWeek,
  buildDetailSummary,
  buildPeople,
  decodeProjectName,
  seriesRange,
  type ProjectDayRow,
  type ProjectPersonInfo,
} from "./project-detail";

const H = 3600;
const week14: Period = { mode: "week", from: "2026-03-30", to: "2026-04-05" };
const week13: Period = { mode: "week", from: "2026-03-23", to: "2026-03-29" };

const rows: ProjectDayRow[] = [
  { userId: 1, date: "2026-03-30", seconds: 8 * H, billableSeconds: 6 * H }, // Mon, week 14
  { userId: 2, date: "2026-03-31", seconds: 4 * H, billableSeconds: 0 }, // Tue, week 14
  { userId: 1, date: "2026-03-24", seconds: 5 * H, billableSeconds: 5 * H }, // Tue, week 13
];
const info = new Map<number, ProjectPersonInfo>([
  [1, { name: "Ann", title: null, departmentId: "d1", departmentName: "HVAC" }],
  [2, { name: "Ben", title: "Engineer", departmentId: null, departmentName: null }],
]);

describe("buildByDay", () => {
  it("lists the seven days of the week and splits billable from the rest", () => {
    const { title, buckets } = buildByDay(rows, week14);
    expect(title).toBe("Hours by day · Week 14");
    expect(buckets.map((b) => b.label)).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    expect(buckets[0]).toMatchObject({ billable: 6, nonBillable: 2 });
    expect(buckets[1]).toMatchObject({ billable: 0, nonBillable: 4 });
    expect(buckets[6]).toMatchObject({ billable: 0, nonBillable: 0 });
  });

  it("adds up each weekday across a month, still seven bars", () => {
    const { title, buckets } = buildByDay(rows, { mode: "month", from: "2026-03-01", to: "2026-03-31" });
    expect(title).toBe("Hours by day · March 2026");
    expect(buckets.map((b) => b.label)).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    expect(buckets[0]).toMatchObject({ billable: 6, nonBillable: 2 }); // Mon 30 Mar
    expect(buckets[1]).toMatchObject({ billable: 5, nonBillable: 4 }); // Tue 24 Mar + Tue 31 Mar
  });
});

describe("buildByWeek", () => {
  it("ends with the given week, oldest first", () => {
    const weeks = buildByWeek(rows, "2026-03-30", 2);
    expect(weeks.map((w) => w.label)).toEqual(["W13", "W14"]);
    expect(weeks[0]).toMatchObject({ billable: 5, nonBillable: 0 });
    expect(weeks[1]).toMatchObject({ billable: 6, nonBillable: 6 });
  });
});

describe("buildPeople", () => {
  it("ranks by hours and shares the project's hours between people", () => {
    const people = buildPeople(rows.slice(0, 2), info);
    expect(people.map((p) => p.name)).toEqual(["Ann", "Ben"]);
    expect(people[0]).toMatchObject({ hours: 8, billableHours: 6, share: 66.7 });
    expect(people[1].share).toBe(33.3);
  });

  it("leaves out people the viewer may not see", () => {
    expect(buildPeople(rows.slice(0, 2), new Map([[2, info.get(2)!]])).map((p) => p.id)).toEqual([2]);
  });
});

describe("buildDetailSummary", () => {
  it("totals the period and compares with the one before", () => {
    expect(buildDetailSummary(rows, week14, week13, 10, 120 * H)).toEqual({
      hours: 12,
      hoursChange: 7,
      billableHours: 6,
      billablePercent: 50,
      peopleLogged: 2,
      staff: 10,
      sharePercent: 10,
      totalHours: 120,
    });
  });
});

describe("seriesRange", () => {
  it("reaches back over the weekly trend and forward to the end of the period", () => {
    expect(seriesRange(week14, week13, "2026-03-30")).toEqual({ from: "2026-01-12", to: "2026-04-05" });
  });
});

describe("decodeProjectName", () => {
  it("decodes escapes and tolerates a bare percent sign", () => {
    expect(decodeProjectName("Tecaflex%20facility")).toBe("Tecaflex facility");
    expect(decodeProjectName("100%")).toBe("100%");
  });
});
