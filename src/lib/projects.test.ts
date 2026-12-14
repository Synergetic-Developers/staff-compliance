import { describe, expect, it } from "vitest";
import { buildProjects, buildSummary, type ProjectUsage } from "./projects";

const H = 3600;
const usage: ProjectUsage[] = [
  { projectName: "Alpha", userId: 1, seconds: 30 * H, billableSeconds: 30 * H },
  { projectName: "Alpha", userId: 2, seconds: 10 * H, billableSeconds: 0 },
  { projectName: "Beta", userId: 2, seconds: 20 * H, billableSeconds: 0 },
  { projectName: "Idle", userId: 3, seconds: 0, billableSeconds: 0 },
];
const divisionOf = new Map<number, string | null>([
  [1, "Mechanical"],
  [2, "Electrical"],
  [3, null],
]);

describe("buildProjects", () => {
  const rows = buildProjects(usage, divisionOf);

  it("sums per project, biggest first, and drops projects with no hours", () => {
    expect(rows.map((r) => r.name)).toEqual(["Alpha", "Beta"]);
    expect(rows[0]).toMatchObject({ hours: 40, billableHours: 30, people: 2, share: 67 });
  });

  it("names the division with the most hours as lead", () => {
    expect(rows[0].lead).toBe("Mechanical");
    expect(rows[1].lead).toBe("Electrical");
  });
});

describe("buildSummary", () => {
  it("totals hours, billable share and people", () => {
    const rows = buildProjects(usage, divisionOf);
    expect(buildSummary(rows, usage, 4, 10, 45)).toEqual({
      hours: 60,
      expectedHours: 180,
      billableHours: 30,
      billablePercent: 50,
      peopleLogged: 2,
      staff: 4,
      projectsWithHours: 2,
      projects: 10,
    });
  });

  it("does not divide by zero with no usage", () => {
    expect(buildSummary([], [], 0, 0, 45).billablePercent).toBe(0);
  });
});
