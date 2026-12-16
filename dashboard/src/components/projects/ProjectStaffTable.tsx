"use client";

import { Fragment } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SearchX } from "lucide-react";
import { SortArrows } from "@/components/icons/figma";
import { Pager } from "@/components/overview/Pager";
import { PillSelect } from "@/components/overview/PillSelect";
import { DownloadButton } from "@/components/shared/DownloadButton";
import { EmptyState } from "@/components/shared/EmptyState";
import { STICKY_FIRST } from "@/components/projects/ProjectsTable";
import { GroupHeaderRow, GroupHours, useCollapsedGroups } from "@/components/shared/GroupHeaderRow";
import type { ProjectPerson } from "@/lib/project-detail";
import { usePersistedState } from "@/hooks/use-persisted-state";
import { cn } from "@/lib/utils";

type Tab = "all" | "billable" | "non-billable";
type GroupBy = "none" | "department";

const GROUP_OPTIONS: { value: GroupBy; label: string }[] = [
  { value: "none", label: "None" },
  { value: "department", label: "Department" },
];

const num = (n: number) => n.toLocaleString("en-US");
const departmentOf = (p: ProjectPerson) => p.departmentName ?? "No department";
const isBillable = (p: ProjectPerson) => p.billableHours > 0;

const HEAD = "px-0 text-left text-[14px] font-medium text-white";

/** A number in the table with its unit in the muted smaller type, e.g. "45 hrs". */
function Amount({ value, unit }: { value: number; unit: string }) {
  return (
    <>
      <span className="text-sm font-medium text-ink">{num(value)}</span>{" "}
      <span className="text-[13px] text-body">{unit}</span>
    </>
  );
}

interface ProjectStaffTableProps {
  people: ProjectPerson[];
}

export function ProjectStaffTable({ people }: ProjectStaffTableProps) {
  const [tab, setTab] = usePersistedState<Tab>("people:tab", "all");
  const [search, setSearch] = usePersistedState("people:search", "");
  const [groupBy, setGroupBy] = usePersistedState<GroupBy>("people:groupBy", "none");
  const [dir, setDir] = usePersistedState<1 | -1>("people:dir", -1); // hours logged, biggest first
  const [pageSize, setPageSize] = usePersistedState("people:pageSize", 8);
  const [page, setPage] = usePersistedState("people:page", 0);
  const { collapsed, toggle } = useCollapsedGroups();
  const periodQuery = useSearchParams().toString(); // keeps the selected period on the staff page

  const billableCount = people.filter(isBillable).length;
  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "all", label: "All", count: people.length },
    { id: "billable", label: "Billable", count: billableCount },
    { id: "non-billable", label: "Non-billable only", count: people.length - billableCount },
  ];

  const query = search.trim().toLowerCase();
  const rows = people
    .filter((p) => (tab === "all" ? true : tab === "billable" ? isBillable(p) : !isBillable(p)))
    .filter((p) => !query || [p.name, p.title, p.departmentName].some((v) => v?.toLowerCase().includes(query)))
    .sort(
      (a, b) =>
        (groupBy === "none" ? 0 : departmentOf(a).localeCompare(departmentOf(b))) ||
        (a.hours - b.hours) * dir ||
        a.name.localeCompare(b.name),
    );

  // A group header totals the whole group, not just the rows on this page.
  const groups = new Map<string, ProjectPerson[]>();
  if (groupBy === "department") {
    for (const r of rows) groups.set(departmentOf(r), [...(groups.get(departmentOf(r)) ?? []), r]);
  }

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const visible = rows.slice(current * pageSize, (current + 1) * pageSize);
  const reset = () => setPage(0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 py-4">
        <div className="w-full md:w-auto md:min-w-[160px] md:max-w-[240px] md:flex-1">
          <input
            type="search"
            aria-label="Search people"
            placeholder="Search people"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              reset();
            }}
            className="h-11 w-full border-b border-[var(--color-line-input)] bg-transparent text-base text-ink outline-none placeholder:text-ink-muted focus:border-ink md:h-[30px] md:text-[13px]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 md:gap-3">
          <PillSelect
            label="Show"
            value={tab}
            options={tabs.map((t) => ({ value: t.id, label: `${t.label} (${t.count})` }))}
            align="start"
            onChange={(v) => {
              setTab(v);
              reset();
            }}
          />
          <PillSelect
            label="Group by"
            value={groupBy}
            options={GROUP_OPTIONS}
            onChange={(v) => {
              setGroupBy(v);
              reset();
            }}
          />
          <DownloadButton
            filename="project-staff"
            count={rows.length}
            build={() => ({
              header: ["Name", "Title", "Department", "Hours logged", "Billable hours", "Share of project %"],
              rows: rows.map((p) => [p.name, p.title, p.departmentName, p.hours, p.billableHours, p.share]),
            })}
          />
        </div>
      </div>

      <div className={cn("overflow-x-auto", STICKY_FIRST)}>
        <table className="w-full min-w-[900px] table-fixed border-collapse">
          <thead>
            <tr className="h-11 bg-head">
              <th scope="col" className={cn(HEAD, "w-[180px] pl-5 md:w-[300px]")}>
                Name
              </th>
              <th scope="col" className={cn(HEAD, "w-[220px]")}>
                Department
              </th>
              <th scope="col" className={cn(HEAD, "w-[190px]")} aria-sort={dir === 1 ? "ascending" : "descending"}>
                <button
                  type="button"
                  onClick={() => {
                    setDir(dir === 1 ? -1 : 1);
                    reset();
                  }}
                  className="flex h-11 items-center gap-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Hours logged
                  <SortArrows className="text-white" active={dir === 1 ? "asc" : "desc"} />
                </button>
              </th>
              <th scope="col" className={cn(HEAD, "w-[190px]")}>
                Billable
              </th>
              <th scope="col" className={cn(HEAD, "w-[190px]")}>
                Share of project
              </th>
              <th scope="col">
                <span className="sr-only">Spacer</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={6} className="!static">
                  <div className="sticky left-0 w-[calc(100vw-2rem)] md:w-auto">
                    <EmptyState
                      icon={SearchX}
                      title="No people found"
                      description="Try a different filter, search or week."
                      className="py-10"
                    />
                  </div>
                </td>
              </tr>
            )}
            {visible.map((p, i) => {
              const group = groupBy === "department" ? departmentOf(p) : null;
              const newGroup = group !== null && (i === 0 || group !== departmentOf(visible[i - 1]));
              const open = group === null || !collapsed.has(group);
              const members = group === null ? [] : (groups.get(group) ?? []);
              return (
                <Fragment key={p.id}>
                  {newGroup && (
                    <GroupHeaderRow
                      name={group}
                      count={`· ${members.length} ${members.length === 1 ? "person" : "people"}`}
                      open={open}
                      onToggle={() => toggle(group)}
                      span={2}
                      cells={[
                        <GroupHours value={members.reduce((sum, m) => sum + m.hours, 0)} />,
                        <GroupHours value={members.reduce((sum, m) => sum + m.billableHours, 0)} />,
                        `${Math.round(members.reduce((sum, m) => sum + m.share, 0) * 10) / 10}%`,
                        null,
                      ]}
                    />
                  )}
                  {open && (
                  <tr className="h-14 border-t border-line bg-canvas">
                    <td className="overflow-hidden pl-5">
                      <Link
                        href={`/overview/staff/${p.id}${periodQuery ? `?${periodQuery}` : ""}`}
                        className="block truncate text-sm font-medium text-ink outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {p.name}
                      </Link>
                      {p.title && <p className="truncate text-[13px] font-light text-ink-muted">{p.title}</p>}
                    </td>
                    <td className="truncate pr-2 text-sm text-body">{p.departmentName ?? "—"}</td>
                    <td className="whitespace-nowrap">
                      <Amount value={p.hours} unit="hrs" />
                    </td>
                    <td className="whitespace-nowrap">
                      <Amount value={p.billableHours} unit="hrs" />
                    </td>
                    <td className="text-sm font-medium text-ink">{p.share}%</td>
                    <td />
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
          reset();
        }}
        page={current}
        pageCount={pageCount}
        onPageChange={setPage}
      />
    </div>
  );
}
