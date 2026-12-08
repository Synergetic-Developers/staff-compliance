"use client";

import { Fragment, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, SearchX } from "lucide-react";
import { ChevronLeft, ChevronRight, ChevronsUpDownSm } from "@/components/icons/figma";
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
import { EXPECTED_HOURS, type StaffRow } from "@/lib/overview";
import { cn } from "@/lib/utils";

type Tab = "all" | "compliant" | "non-compliant";
type GroupBy = "none" | "division" | "department";
type SortKey = "name" | "division" | "department" | "weeks";
interface Sort {
  key: SortKey;
  dir: 1 | -1;
}

const PAGE_SIZES = [8, 16, 32, 64].map((n) => ({ value: String(n), label: String(n) }));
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
}

export function StaffTable({ staff, showDivision }: StaffTableProps) {
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [groupBy, setGroupBy] = useState<GroupBy>("none");
  const [explicitSort, setSort] = useState<Sort | null>(null);
  const [pageSize, setPageSize] = useState(8);
  const [page, setPage] = useState(0);
  const [department, setDepartment] = useState("all"); // a departmentId, or "all"

  const compliantCount = staff.filter((s) => s.compliant).length;
  const departments = [
    ...new Map(staff.flatMap((s) => (s.departmentId ? [[s.departmentId, s.departmentName ?? ""] as const] : []))),
  ].sort((a, b) => a[1].localeCompare(b[1]));
  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "all", label: "All", count: staff.length },
    { id: "compliant", label: "Compliant", count: compliantCount },
    { id: "non-compliant", label: "Non-compliant", count: staff.length - compliantCount },
  ];

  // Non-compliant defaults to longest streak first; everything else to A–Z.
  const sort: Sort =
    explicitSort ?? (tab === "non-compliant" ? { key: "weeks", dir: -1 } : { key: "name", dir: 1 });
  const showWeeks = tab === "non-compliant";
  const columns = 4 + (showDivision ? 1 : 0) + (showWeeks ? 1 : 0);

  const query = search.trim().toLowerCase();
  const rows = staff
    .filter((s) => (tab === "all" ? true : tab === "compliant" ? s.compliant : !s.compliant))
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

  // Department header: sort, plus a filter that narrows the rows to one department.
  const departmentHeader = () =>
    departments.length > 1 ? (
      <th
        scope="col"
        className="px-0 text-left text-[13px] font-medium text-body"
        aria-sort={sort.key === "department" ? (sort.dir === 1 ? "ascending" : "descending") : undefined}
      >
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Department
            {sortIcon("department")}
            {department !== "all" && (
              <span role="img" aria-label="Filtered" className="size-1.5 rounded-full bg-brand" />
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-[60vh] w-60 overflow-y-auto">
            <DropdownMenuLabel>Sort</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => setSort({ key: "department", dir: 1 })}>A to Z</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setSort({ key: "department", dir: -1 })}>Z to A</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Filter by department</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={department}
              onValueChange={(v) => {
                setDepartment(v);
                setPage(0);
              }}
            >
              <DropdownMenuRadioItem value="all">All departments</DropdownMenuRadioItem>
              {departments.map(([id, name]) => (
                <DropdownMenuRadioItem key={id} value={id}>
                  {name}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </th>
    ) : (
      <Th sortKey="department">Department</Th>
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
              <Th className="w-[280px] pl-5">Name</Th>
              {showDivision && <Th sortKey="division">Division</Th>}
              {departmentHeader()}
              <Th>Compliance</Th>
              <Th>Hours logged</Th>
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
              return (
                <Fragment key={row.id}>
                  {newGroup && (
                    <tr className="border-t border-line bg-field/50">
                      <th
                        scope="colgroup"
                        colSpan={columns}
                        className="px-5 py-2 text-left text-[13px] font-medium text-ink"
                      >
                        {label}{" "}
                        <span className="font-normal text-ink-muted">
                          {rows.filter((r) => groupLabel(r, groupBy) === label).length}
                        </span>
                      </th>
                    </tr>
                  )}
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
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-line px-5 py-[13px]">
        <PillSelect
          label="Rows per page"
          value={String(pageSize)}
          options={PAGE_SIZES}
          align="start"
          onChange={(v) => {
            setPageSize(Number(v));
            setPage(0);
          }}
        />
        <div className="flex items-center gap-2.5">
          <p className="text-[13px] font-medium text-ink">
            Page {current + 1} of {pageCount}
          </p>
          {[
            { label: "Previous page", icon: ChevronLeft, to: current - 1, disabled: current === 0 },
            { label: "Next page", icon: ChevronRight, to: current + 1, disabled: current >= pageCount - 1 },
          ].map(({ label, icon: Icon, to, disabled }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              disabled={disabled}
              onClick={() => setPage(to)}
              className="flex h-[30px] w-[30px] items-center justify-center rounded-full border border-[var(--color-line-input)] bg-canvas text-ink outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
            >
              <Icon className="h-4 w-4" aria-hidden />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
