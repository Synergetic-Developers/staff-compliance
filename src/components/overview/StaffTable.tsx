"use client";

import { Fragment, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, SearchX } from "lucide-react";
import { ChevronsUpDownSm } from "@/components/icons/figma";
import { Pager } from "@/components/overview/Pager";
import { PillSelect } from "@/components/overview/PillSelect";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/shared/EmptyState";
import { GroupHeaderRow, useCollapsedGroups } from "@/components/shared/GroupHeaderRow";
import { averageCompliance, EXPECTED_HOURS, type StaffRow } from "@/lib/overview";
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
  showDivision: boolean;
  /** The weeks-non-compliant column only makes sense when a whole week is selected. */
  showStreak: boolean;
}

export function StaffTable({ staff, showDivision, showStreak }: StaffTableProps) {
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [groupBy, setGroupBy] = useState<GroupBy>("none");
  const [explicitSort, setSort] = useState<Sort | null>(null);
  const [pageSize, setPageSize] = useState(8);
  const [page, setPage] = useState(0);
  const [department, setDepartment] = useState("all"); // a departmentId, or "all"
  const [division, setDivision] = useState("all"); // a divisionId, or "all"
  const { collapsed, toggle } = useCollapsedGroups();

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

  const query = search.trim().toLowerCase();
  const rows = staff
    .filter((s) => (tab === "all" ? true : tab === "compliant" ? s.compliant : !s.compliant))
    .filter((s) => division === "all" || s.divisionId === division)
    .filter((s) => department === "all" || s.departmentId === department)
    .filter(
      (s) =>
        !query ||
        [s.name, s.title, s.divisionName, s.departmentName].some((v) =>
          v?.toLowerCase().includes(query),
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
      <ChevronsUpDownSm className="text-body" />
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
      <th
        scope="col"
        className="px-0 text-left text-[13px] font-medium text-body"
        aria-sort={sort.key === sortKey ? (sort.dir === 1 ? "ascending" : "descending") : undefined}
      >
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {label}
            {sortIcon(sortKey)}
            {value !== "all" && (
              <span role="img" aria-label="Filtered" className="size-1.5 rounded-full bg-brand" />
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-[60vh] w-60 overflow-y-auto">
            <DropdownMenuLabel>Sort</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => setSort({ key: sortKey, dir: 1 })}>A to Z</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setSort({ key: sortKey, dir: -1 })}>Z to A</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Filter by {label.toLowerCase()}</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={value}
              onValueChange={(v) => {
                onChange(v);
                setPage(0);
              }}
            >
              <DropdownMenuRadioItem value="all">All {plural}</DropdownMenuRadioItem>
              {options.map(([id, name]) => (
                <DropdownMenuRadioItem key={id} value={id}>
                  {name}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </th>
    ) : (
      <Th sortKey={sortKey}>{label}</Th>
    );

  const Th = ({ children, sortKey, className }: { children: ReactNode; sortKey?: SortKey; className?: string }) => (
    <th
      scope="col"
      className={cn("px-0 text-left text-[13px] font-medium text-body", className)}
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
        <div className="flex items-center gap-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={tab === t.id}
              onClick={() => {
                setTab(t.id);
                setPage(0);
              }}
              className={cn(
                "flex h-[30px] items-center gap-1.5 rounded-full px-3.5 text-[13px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                tab === t.id ? "bg-field text-ink" : "text-body hover:bg-field/60",
              )}
            >
              <span className="font-medium">{t.label}</span>
              <span className="text-ink-muted">{t.count}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <input
            type="search"
            aria-label="Search staff"
            placeholder="Search anything"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="h-[30px] w-[240px] max-w-full border-b border-[var(--color-line-input)] bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted focus:border-ink"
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
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] table-fixed border-collapse">
          <thead>
            <tr className="h-11 bg-head">
              <Th sortKey="name" className="w-[280px] pl-5">Name</Th>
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
                        `${members.reduce((sum, m) => sum + m.hours, 0)} hrs`,
                        ...(showWeeks ? [null] : []),
                      ]}
                    />
                  )}
                  {open && (
                  <tr className="h-14 border-t border-line">
                    <td className="overflow-hidden pl-5">
                      <p className="truncate text-sm font-medium text-ink">{row.name}</p>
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
                      <span className="text-[13px] text-body">of {EXPECTED_HOURS} hrs</span>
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
