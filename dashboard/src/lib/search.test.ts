import { describe, expect, it } from "vitest";
import type { KimaiStaff } from "./overview";
import { searchDirectory, type VisiblePerson } from "./search";

const eng = { id: "Engineering", name: "Engineering", divisionId: "Technical" };
const tech = { id: "Technical", name: "Technical" };
const person = (id: number, name: string, extra: Partial<KimaiStaff> = {}): VisiblePerson => ({
  person: { id, name, email: `${name.split(" ")[0]!.toLowerCase()}@example.com`, title: null, registeredOn: null, division: null, department: null, ...extra },
  department: eng,
  division: tech,
});
const people = [person(1, "Amina Otieno", { title: "Engineer" }), person(2, "Brian Kamau"), person(3, "Tamina Njeri")];

describe("searchDirectory", () => {
  it("matches staff by name, email or title, case-insensitively, name prefixes first", () => {
    const r = searchDirectory("AMINA", people, []);
    expect(r.staff.map((s) => s.title)).toEqual(["Amina Otieno", "Tamina Njeri"]);
    expect(searchDirectory("brian@", people, []).staff).toHaveLength(1);
    expect(searchDirectory("engineer", people, []).staff[0]).toMatchObject({
      href: "/overview/staff/1",
      subtitle: "Engineer · Engineering",
    });
  });

  it("returns each matching unit once, linked by its encoded id", () => {
    const r = searchDirectory("tech", people, []);
    expect(r.divisions).toEqual([
      { id: "Technical", title: "Technical", subtitle: "Division", href: "/overview/divisions/Technical" },
    ]);
    expect(r.departments).toEqual([]);
    expect(searchDirectory("engin", people, []).departments).toHaveLength(1);
  });

  it("never surfaces units nobody visible belongs to", () => {
    expect(searchDirectory("engin", [], []).departments).toEqual([]);
  });

  it("links projects by encoded name and caps each group", () => {
    const names = Array.from({ length: 9 }, (_, i) => `Alpha ${i}`);
    const r = searchDirectory("alpha", people, names);
    expect(r.projects).toHaveLength(5);
    expect(searchDirectory("a", [], ["R&D / Lab"]).projects[0]!.href).toBe("/projects/R%26D%20%2F%20Lab");
  });
});
