"use client";

import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, SearchX } from "lucide-react";
import { ChevronsUpDownSm } from "@/components/icons/figma";
import { Pager } from "@/components/overview/Pager";
import { PillSelect } from "@/components/overview/PillSelect";
import { DownloadButton } from "@/components/shared/DownloadButton";
import { EmptyState } from "@/components/shared/EmptyState";
import { FilterHeader } from "@/components/shared/FilterHeader";
import { GroupHeaderRow, GroupHours, useCollapsedGroups } from "@/components/shared/GroupHeaderRow";
import { averageCompliance, type StaffRow } from "@/lib/overview";
import { usePersistedState } from "@/hooks/use-persisted-state";
import { cn } from "@/lib/utils";

type Tab = "all" | "compliant" | "non-compliant";
type GroupBy = "none" | "division" | "department";
type SortKey = "name" | "division" | "department" | "compliance" | "hours" | "weeks";
interface Sort {
  key: SortKey;
  dir: 1 | -1;
}

const GROUP_OPTIONS: { value: GroupBy; label: string }[] = [
  { value: "none", label: "None" },
  { value: "division", label: "Division" },
  { value: "department", label: "Department" },
];

const text = (a: string | null, b: string | null) => (a ?? "").localeCompare(b ?? "");
const COMPARE: Record<SortKey, (a: StaffRow, b: StaffRow) => number> = {
  name: (a, b) => text(a.name, b.name),
  division: (a, b) => text(a.divisionName, b.divisionName),
  department: (a, b) => text(a.departmentName, b.departmentName),
  compliance: (a, b) => a.compliance - b.compliance,
  hours: (a, b) => a.hours - b.hours,
  weeks: (a, b) => a.nonCompliantWeeks - b.nonCompliantWeeks,
};

const groupLabel = (row: StaffRow, groupBy: GroupBy) =>
  groupBy === "division"
    ? (row.divisionName ?? "No division")
    : (row.departmentName ?? "No department");

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

interface StaffTableProps {
  staff: StaffRow[];
  /** What one person is expected to log in the selected day, week or month. */
  expectedHours: number;
  showDivision: boolean;
  /** The weeks-non-compliant column only makes sense when a whole week is selected. */
  showStreak: boolean;
}

export function StaffTable({ staff, expectedHours, showDivision, showStreak }: StaffTableProps) {
  const [tab, setTab] = usePersistedState<Tab>("staff:tab", "all");
  const [search, setSearch] = usePersistedState("staff:search", "");
  const [groupBy, setGroupBy] = usePersistedState<GroupBy>("staff:groupBy", "none");
  const [explicitSort, setSort] = usePersistedState<Sort | null>("staff:explicitSort", null);
  const [pageSize, setPageSize] = usePersistedState("staff:pageSize", 8);
  const [page, setPage] = usePersistedState("staff:page", 0);
  const [department, setDepartment] = usePersistedState("staff:department", "all"); // a departmentId, or "all"
  const [division, setDivision] = usePersistedState("staff:division", "all"); // a divisionId, or "all"
  const { collapsed, toggle } = useCollapsedGroups();
  const query = useSearchParams().toString();

  const compliantCount = staff.filter((s) => s.compliant).length;
  const departments = [
    ...new Map(staff.flatMap((s) => (s.departmentId ? [[s.departmentId, s.departmentName ?? ""] as const] : []))),
  ].sort((a, b) => a[1].localeCompare(b[1]));
  const divisions = [
    ...new Map(staff.flatMap((s) => (s.divisionId ? [[s.divisionId, s.divisionName ?? ""] as const] : []))),
  ].sort((a, b) => a[1].localeCompare(b[1]));
  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "all", label: "All", count: staff.length },
    { id: "compliant", label: "Compliant", count: compliantCount },
    { id: "non-compliant", label: "Non-compliant", count: staff.length - compliantCount },
  ];

  // Non-compliant defaults to longest streak first (when streaks are shown); everything else to A–Z.
  const showWeeks = showStreak && tab === "non-compliant";
  const sort: Sort = explicitSort ?? (showWeeks ? { key: "weeks", dir: -1 } : { key: "name", dir: 1 });
  const columns = 4 + (showDivision ? 1 : 0) + (showWeeks ? 1 : 0);

  const term = search.trim().toLowerCase();
  const rows = staff
    .filter((s) =>
      tab === "all" ? true : tab === "compliant" ? s.compliant : !s.compliant,
    )
    .filter((s) => division === "all" || s.divisionId === division)
    .filter((s) => department === "all" || s.departmentId === department)
    .filter(
      (s) =>
        !term ||
        [s.name, s.title, s.divisionName, s.departmentName].some((v) =>
          v?.toLowerCase().includes(term),
        ),
    )
    .sort(
      (a, b) =>
        (groupBy === "none" ? 0 : text(groupLabel(a, groupBy), groupLabel(b, groupBy))) ||
        COMPARE[sort.key](a, b) * sort.dir ||
        text(a.name, b.name),
    );

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const visible = rows.slice(current * pageSize, (current + 1) * pageSize);

  const toggleSort = (key: SortKey) => {
    setSort({ key, dir: sort.key === key ? (-sort.dir as 1 | -1) : 1 });
    setPage(0);
  };

  const sortIcon = (key: SortKey) =>
    sort.key !== key ? (
      <ChevronsUpDownSm className="text-white" />
    ) : sort.dir === 1 ? (
      <ArrowUp className="h-3.5 w-3.5" aria-hidden />
    ) : (
      <ArrowDown className="h-3.5 w-3.5" aria-hidden />
    );

  // Division / Department header: sort, plus a filter that narrows the rows to one unit.
  const filterHeader = (
    sortKey: "division" | "department",
    label: string,
    plural: string,
    options: (readonly [string, string])[],
    value: string,
    onChange: (value: string) => void,
  ) =>
    options.length > 1 ? (
      <FilterHeader
        label={label}
        plural={plural}
        options={options}
        value={value}
        onChange={(v) => {
          onChange(v);
          setPage(0);
        }}
        sort={{
          icon: sortIcon(sortKey),
          dir: sort.key === sortKey ? sort.dir : null,
          onSort: (dir) => setSort({ key: sortKey, dir }),
        }}
      />
    ) : (
      <Th sortKey={sortKey}>{label}</Th>
    );

  const Th = ({ children, sortKey, className }: { children: ReactNode; sortKey?: SortKey; className?: string }) => (
    <th
      scope="col"
      className={cn("px-0 text-left text-[14px] font-medium text-white", className)}
      aria-sort={
        sortKey && sort.key === sortKey ? (sort.dir === 1 ? "ascending" : "descending") : undefined
      }
    >
      {sortKey ? (
        <button
          type="button"
          onClick={() => toggleSort(sortKey)}
          className="flex items-center gap-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {children}
          {sortIcon(sortKey)}
        </button>
      ) : (
        children
      )}
    </th>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 py-4">
        <div className="min-w-[160px] max-w-[240px] flex-1 max-md:max-w-none max-md:basis-full">
          <input
            type="search"
            aria-label="Search staff"
            placeholder="Search anything"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="h-11 w-full border-b border-[var(--color-line-input)] bg-transparent text-base text-ink md:h-[30px] md:text-[13px] outline-none placeholder:text-ink-muted focus:border-ink"
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <PillSelect
            label="Show"
            value={tab}
            options={tabs.map((t) => ({ value: t.id, label: `${t.label} (${t.count})` }))}
            align="start"
            onChange={(v) => {
              setTab(v);
              setPage(0);
            }}
          />
          <PillSelect
            label="Group by"
            value={groupBy}
            options={GROUP_OPTIONS}
            onChange={(v) => {
              setGroupBy(v);
              setPage(0);
            }}
          />
          <DownloadButton
            filename="staff"
            count={rows.length}
            build={() => ({
              header: [
                "Name",
                "Title",
                ...(showDivision ? ["Division"] : []),
                "Department",
                "Compliance %",
                "Hours logged",
                "Expected hours",
                ...(showWeeks ? ["Weeks non-compliant"] : []),
              ],
              rows: rows.map((s) => [
                s.name,
                s.title,
                ...(showDivision ? [s.divisionName] : []),
                s.departmentName,
                s.compliance,
                s.hours,
                expectedHours,
                ...(showWeeks ? [s.nonCompliantWeeks] : []),
              ]),
            })}
          />
        </div>
      </div>

      <div className="overflow-x-auto slim-scroll">
        <table className="w-full min-w-[720px] table-fixed border-collapse">
          <thead>
            <tr className="h-11 bg-head">
              <Th sortKey="name" className="sticky left-0 z-10 w-[168px] bg-head pl-4 md:w-[280px] md:pl-5">Name</Th>
              {showDivision && filterHeader("division", "Division", "divisions", divisions, division, setDivision)}
              {filterHeader("department", "Department", "departments", departments, department, setDepartment)}
              <Th sortKey="compliance">Compliance</Th>
              <Th sortKey="hours">Hours logged</Th>
              {showWeeks && <Th sortKey="weeks">Non-compliant for</Th>}
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={columns}>
                  <EmptyState
                    icon={SearchX}
                    title="No staff found"
                    description="Try a different filter or search."
                    className="py-10"
                  />
                </td>
              </tr>
            )}
            {visible.map((row, i) => {
              const label = groupBy === "none" ? null : groupLabel(row, groupBy);
              const newGroup = label !== null && (i === 0 || label !== groupLabel(visible[i - 1], groupBy));
              const open = label === null || !collapsed.has(label);
              const members = label === null ? [] : rows.filter((r) => groupLabel(r, groupBy) === label);
              const average = averageCompliance(members);
              return (
                <Fragment key={row.id}>
                  {newGroup && (
                    <GroupHeaderRow
                      name={label}
                      count={`· ${members.length} staff`}
                      open={open}
                      onToggle={() => toggle(label)}
                      span={showDivision ? 3 : 2}
                      cells={[
                        average === null ? "—" : `${average}%`,
                        <GroupHours value={members.reduce((sum, m) => sum + m.hours, 0)} />,
                        ...(showWeeks ? [null] : []),
                      ]}
                    />
                  )}
                  {open && (
                  <tr className="h-14 border-t border-line">
                    <td className="sticky left-0 z-10 overflow-hidden bg-canvas pl-4 shadow-[1px_0_0_var(--color-line)] md:pl-5 md:shadow-none">
                      <Link
                        href={`/overview/staff/${row.id}${query ? `?${query}` : ""}`}
                        className="block truncate text-sm font-medium text-ink outline-none after:absolute after:inset-0 hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {row.name}
                      </Link>
                      {row.title && (
                        <p className="truncate text-[13px] font-light text-ink-muted">{row.title}</p>
                      )}
                    </td>
                    {showDivision && (
                      <td className="truncate pr-2 text-sm text-body">{row.divisionName ?? "—"}</td>
                    )}
                    <td className="truncate pr-2 text-sm text-body">{row.departmentName ?? "—"}</td>
                    <td className={cn("text-sm font-medium", row.compliant ? "text-ink" : "text-low")}>
                      {row.compliance}%
                    </td>
                    <td className="whitespace-nowrap text-sm">
                      <span className="font-medium text-ink">{row.hours}</span>{" "}
                      <span className="text-[13px] text-body">of {expectedHours} hrs</span>
                    </td>
                    {showWeeks && (
                      <td className="text-sm font-medium text-ink">
                        {plural(row.nonCompliantWeeks, "week")}
                      </td>
                    )}
                  </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <Pager
        pageSize={pageSize}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(0);
        }}
        page={current}
        pageCount={pageCount}
        onPageChange={setPage}
      />
    </div>
  );
}
