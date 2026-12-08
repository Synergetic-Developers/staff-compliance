import { describe, expect, it } from "vitest";
import {
  expandRoleGrants,
  hasAnyRole,
  parseRoleList,
  validateRolesScope,
} from "./roles";

describe("roles", () => {
  it("parseRoleList drops unknown roles and duplicates", () => {
    expect(parseRoleList("admin, bogus,admin,exco")).toEqual(["admin", "exco"]);
    expect(parseRoleList(null)).toEqual([]);
  });

  it("hasAnyRole matches comma strings and arrays, never unknown roles", () => {
    expect(hasAnyRole("exco,admin", ["admin"])).toBe(true);
    expect(hasAnyRole(["division_lead"], ["admin"])).toBe(false);
    expect(hasAnyRole("superuser", ["superuser"])).toBe(false);
  });

  it("validateRolesScope requires scope for leads", () => {
    expect(validateRolesScope([], [], [])).not.toBeNull();
    expect(validateRolesScope(["division_lead"], [], [])).not.toBeNull();
    expect(validateRolesScope(["department_lead"], [], [])).not.toBeNull();
    expect(validateRolesScope(["admin"], [], [])).toBeNull();
  });

  it("expandRoleGrants scopes leads and leaves admin/exco global", () => {
    expect(expandRoleGrants(["admin", "division_lead"], ["d1", "d2"], [])).toEqual([
      { role: "admin", divisionId: null, departmentId: null },
      { role: "division_lead", divisionId: "d1", departmentId: null },
      { role: "division_lead", divisionId: "d2", departmentId: null },
    ]);
  });
});
