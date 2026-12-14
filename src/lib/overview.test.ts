import { describe, expect, it } from "vitest";
import {
  addWeeks,
  averageCompliance,
  buildStaffRow,
  departmentBreakdown,
  deriveOrgUnits,
  formatWeek,
  isoWeekNumber,
  mondayOf,
  resolveOrg,
  toPercent,
  weekOptions,
  type KimaiStaff,
} from "./overview";

const HOUR = 3600;
const person: KimaiStaff = {
  id: 1,
  email: "a@example.com",
  name: "Test Person",
  title: null,
  registeredOn: "2025-01-01",
  teamIds: [],
};
const noOrg = { division: null, department: null };

describe("weeks", () => {
  it("finds the Monday of any day", () => {
    expect(mondayOf("2026-04-05")).toBe("2026-03-30"); // Sunday
    expect(mondayOf("2026-03-30")).toBe("2026-03-30");
  });

  it("numbers ISO weeks and formats the label", () => {
    expect(isoWeekNumber("2026-03-30")).toBe(14);
    expect(isoWeekNumber("2025-12-29")).toBe(1); // belongs to 2026 week 1
    expect(formatWeek("2026-03-30")).toBe("Week 14 · 30 Mar – 5 Apr 2026");
  });

  it("lists weeks newest first from the last completed week", () => {
    const weeks = weekOptions("2026-12-08", 3); // Tuesday
    expect(weeks).toEqual(["2026-11-30", "2026-11-23", "2026-11-16"]);
  });
});

describe("compliance", () => {
  it("floors the percent against 45 hrs", () => {
    expect(toPercent(45 * HOUR)).toBe(100);
    expect(toPercent(31.5 * HOUR)).toBe(70);
    expect(toPercent(31.4 * HOUR)).toBe(69);
    expect(toPercent(50 * HOUR)).toBe(111);
  });

  it("counts consecutive non-compliant weeks up to the selected week", () => {
    const week = "2026-03-30";
    const weekly = new Map([
      [addWeeks(week, -3), 40 * HOUR], // compliant, ends the streak
      [addWeeks(week, -2), 10 * HOUR],
      [addWeeks(week, -1), 20 * HOUR],
      [week, 5 * HOUR],
    ]);
    const row = buildStaffRow(person, weekly, week, noOrg);
    expect(row.compliant).toBe(false);
    expect(row.nonCompliantWeeks).toBe(3);
  });

  it("is 0 weeks when the selected week is compliant", () => {
    const row = buildStaffRow(person, new Map([["2026-03-30", 45 * HOUR]]), "2026-03-30", noOrg);
    expect(row.compliant).toBe(true);
    expect(row.nonCompliantWeeks).toBe(0);
  });

  it("does not count weeks before the account was registered", () => {
    const newcomer = { ...person, registeredOn: "2026-03-18" }; // week of 16 Mar
    const row = buildStaffRow(newcomer, undefined, "2026-03-30", noOrg);
    expect(row.nonCompliantWeeks).toBe(3); // 16 Mar, 23 Mar, 30 Mar
  });

  it("measures a day or month against its own target instead of the week's", () => {
    const row = buildStaffRow(person, undefined, "2026-03-30", noOrg, { seconds: 9 * HOUR, expectedHours: 9 });
    expect(row.compliance).toBe(100);
    expect(row.hours).toBe(9);
    expect(toPercent(9 * HOUR)).toBe(20); // the same hours against a whole week
  });

  it("caps each person at 100% when averaging", () => {
    expect(averageCompliance([{ compliance: 150 }, { compliance: 50 }])).toBe(75);
    expect(averageCompliance([])).toBeNull();
  });

  it("builds a department breakdown sorted by compliance", () => {
    const row = (departmentId: string, compliance: number) =>
      ({ departmentId, departmentName: departmentId, compliance }) as never;
    const result = departmentBreakdown([row("A", 60), row("B", 90), row("B", 80), row("A", 80)]);
    expect(result.map((d) => [d.id, d.staffCount, d.compliance])).toEqual([
      ["B", 2, 85],
      ["A", 2, 70],
    ]);
  });
});

describe("org units from Kimai teams", () => {
  const teams = [
    { id: 38, name: "Civil & Infrastructure" },
    { id: 39, name: "Corporate Services" },
    { id: 42, name: "CEO's Office" },
    { id: 18, name: "IT" },
    { id: 45, name: "Accounts" },
    { id: 52, name: "Commercial" },
  ];
  // IT: 2 in Corporate Services, 1 in CEO's Office. Accounts: only Corporate Services.
  const memberships = [
    { userId: 1, teamId: 18 },
    { userId: 1, teamId: 39 },
    { userId: 2, teamId: 18 },
    { userId: 2, teamId: 39 },
    { userId: 3, teamId: 18 },
    { userId: 3, teamId: 42 },
    { userId: 4, teamId: 45 },
    { userId: 4, teamId: 39 },
  ];
  const org = deriveOrgUnits(teams, memberships);

  it("treats the known division teams as divisions and the rest as departments", () => {
    expect(org.divisions.map((d) => d.name)).toEqual([
      "CEO's Office",
      "Civil & Infrastructure",
      "Corporate Services",
    ]);
    expect(org.departments.map((d) => d.name)).toEqual(["Accounts", "Commercial", "IT"]);
  });

  it("puts a department under the division most of its members belong to", () => {
    const parent = (name: string) => org.departments.find((d) => d.name === name)?.divisionId;
    expect(parent("IT")).toBe("39");
    expect(parent("Accounts")).toBe("39");
    expect(parent("Commercial")).toBeNull(); // no members
  });

  it("resolves a person's division and department from their team ids", () => {
    const both = resolveOrg([39, 18], org);
    expect([both.division?.id, both.department?.id]).toEqual(["39", "18"]);
    // Department only: the division comes from the department's parent.
    expect(resolveOrg([45], org).division?.id).toBe("39");
    expect(resolveOrg([], org)).toEqual({ division: null, department: null });
  });
});
