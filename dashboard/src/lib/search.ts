import type { KimaiStaff, OrgUnit } from "./overview";

export interface SearchHit {
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

export interface SearchResponse {
  staff: SearchHit[];
  departments: SearchHit[];
  divisions: SearchHit[];
  projects: SearchHit[];
}

/** The server needs two characters; asking sooner only wastes a round trip. */
export const MIN_QUERY = 2;
export const GROUP_LIMIT = 5;

export interface VisiblePerson {
  person: KimaiStaff;
  division: OrgUnit | null;
  department: OrgUnit | null;
}

const has = (q: string, ...fields: (string | null)[]) => fields.some((f) => f?.toLowerCase().includes(q));

/** Names that start with the query first, then alphabetical. */
const rank = (q: string) => (a: SearchHit, b: SearchHit) =>
  Number(b.title.toLowerCase().startsWith(q)) - Number(a.title.toLowerCase().startsWith(q)) ||
  a.title.localeCompare(b.title);

/**
 * Matches the query against the people the viewer may see, and the divisions and departments
 * those people sit in, so a lead never finds a unit they have no one in. `projectNames` are
 * already filtered by the caller.
 */
export function searchDirectory(query: string, visible: readonly VisiblePerson[], projectNames: readonly string[]): SearchResponse {
  const q = query.trim().toLowerCase();
  const top = (hits: SearchHit[]) => hits.sort(rank(q)).slice(0, GROUP_LIMIT);

  const staff = visible
    .filter(({ person }) => has(q, person.name, person.email, person.title))
    .map(({ person, department, division }) => ({
      id: String(person.id),
      title: person.name,
      subtitle: [person.title, department?.name ?? division?.name].filter(Boolean).join(" · ") || person.email,
      href: `/overview/staff/${person.id}`,
    }));

  const departments = new Map<string, SearchHit>();
  const divisions = new Map<string, SearchHit>();
  for (const { department, division } of visible) {
    if (department && has(q, department.name)) {
      departments.set(department.id, {
        id: department.id,
        title: department.name,
        subtitle: division ? `Department · ${division.name}` : "Department",
        href: `/overview/departments/${encodeURIComponent(department.id)}`,
      });
    }
    if (division && has(q, division.name)) {
      divisions.set(division.id, {
        id: division.id,
        title: division.name,
        subtitle: "Division",
        href: `/overview/divisions/${encodeURIComponent(division.id)}`,
      });
    }
  }

  return {
    staff: top(staff),
    departments: top([...departments.values()]),
    divisions: top([...divisions.values()]),
    projects: top(
      projectNames.map((name) => ({
        id: name,
        title: name,
        subtitle: "Project",
        href: `/projects/${encodeURIComponent(name)}`,
      })),
    ),
  };
}
