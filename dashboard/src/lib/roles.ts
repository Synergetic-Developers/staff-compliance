export const APP_ROLES = [
  "admin",
  "division_lead",
  "department_lead",
  "exco",
] as const;

export type AppRole = (typeof APP_ROLES)[number];

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: "Admin",
  division_lead: "Division Lead",
  department_lead: "Department Lead",
  exco: "Exco",
};

export interface RoleGrantSpec {
  role: AppRole;
  divisionId: string | null;
  departmentId: string | null;
}

export function isAppRole(value: unknown): value is AppRole {
  return (
    typeof value === "string" &&
    (APP_ROLES as readonly string[]).includes(value)
  );
}

export function parseRoleList(value: string | readonly string[] | null | undefined): AppRole[] {
  if (!value) return [];
  const raw = typeof value === "string" ? value.split(",") : value;
  const unique = new Set<AppRole>();
  for (const item of raw) {
    const trimmed = item.trim();
    if (isAppRole(trimmed)) {
      unique.add(trimmed);
    }
  }
  return [...unique];
}

export function hasAnyRole(
  userRoles: readonly string[] | string | null | undefined,
  allowedRoles: readonly string[],
): boolean {
  const held = Array.isArray(userRoles) ? userRoles : parseRoleList(userRoles);
  return held.some((role) => allowedRoles.includes(role));
}

/**
 * Validates that every scoped role in a multi-role assignment has at least one
 * matching division or department.
 */
export function validateRolesScope(
  roles: readonly AppRole[],
  divisionIds: readonly string[],
  departmentIds: readonly string[],
): string | null {
  if (roles.length === 0) {
    return "Assign at least one role.";
  }
  if (roles.includes("division_lead") && divisionIds.length === 0) {
    return "A Division Lead must be assigned to at least one division.";
  }
  if (roles.includes("department_lead") && departmentIds.length === 0) {
    return "A Department Lead must be assigned to at least one department.";
  }
  return null;
}

/**
 * Expands a multi-role assignment into individual scoped grant rows:
 * - division_lead -> one grant per divisionId
 * - department_lead -> one grant per departmentId
 * - admin / exco -> one unscoped (global) grant each
 */
export function expandRoleGrants(
  roles: readonly AppRole[],
  divisionIds: readonly string[],
  departmentIds: readonly string[],
): RoleGrantSpec[] {
  const uniqueRoles = [...new Set(roles)];
  const uniqueDivisions = [...new Set(divisionIds)];
  const uniqueDepartments = [...new Set(departmentIds)];

  return uniqueRoles.flatMap((role): RoleGrantSpec[] => {
    if (role === "division_lead") {
      return uniqueDivisions.map((divisionId) => ({
        role,
        divisionId,
        departmentId: null,
      }));
    }
    if (role === "department_lead") {
      return uniqueDepartments.map((departmentId) => ({
        role,
        divisionId: null,
        departmentId,
      }));
    }
    return [{ role, divisionId: null, departmentId: null }];
  });
}

export function grantKey(grant: RoleGrantSpec): string {
  return `${grant.role}:${grant.divisionId ?? ""}:${grant.departmentId ?? ""}`;
}
