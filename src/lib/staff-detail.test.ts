import { describe, expect, it } from "vitest";
import { buildStaffProjects, toHours } from "./staff-detail";

const H = 3600;

describe("buildStaffProjects", () => {
  it("splits billable from the rest, shares the week and sorts by hours", () => {
    const projects = buildStaffProjects([
      { projectName: "Training", userId: 1, seconds: 1.5 * H, billableSeconds: 0 },
      { projectName: "Tecaflex", userId: 1, seconds: 16 * H, billableSeconds: 14 * H },
      { projectName: "Idle", userId: 1, seconds: 0, billableSeconds: 0 },
      { projectName: "Kisumu", userId: 1, seconds: 2.5 * H, billableSeconds: 9 * H }, // billable can't exceed logged
    ]);
    expect(projects).toEqual([
      { name: "Tecaflex", hours: 16, billableHours: 14, nonBillableHours: 2, share: 80 },
      { name: "Kisumu", hours: 2.5, billableHours: 2.5, nonBillableHours: 0, share: 12.5 },
      { name: "Training", hours: 1.5, billableHours: 0, nonBillableHours: 1.5, share: 7.5 },
    ]);
  });

  it("is empty when nothing was logged", () => {
    expect(buildStaffProjects([])).toEqual([]);
  });
});

describe("toHours", () => {
  it("rounds to one decimal", () => {
    expect(toHours(3.54 * H)).toBe(3.5);
    expect(toHours(0)).toBe(0);
  });
});
