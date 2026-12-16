"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SearchX } from "lucide-react";
import { ChevronRight, SortArrows } from "@/components/icons/figma";
import { Pager } from "@/components/overview/Pager";
import { PillSelect } from "@/components/overview/PillSelect";
import { EmptyState } from "@/components/shared/EmptyState";
import { GroupHeaderRow, GroupHours, useCollapsedGroups } from "@/components/shared/GroupHeaderRow";
import type { ProjectRow } from "@/lib/projects";
import { cn } from "@/lib/utils";

type Tab = "all" | "billable" | "non-billable";
type GroupBy = "none" | "lead";

const GROUP_OPTIONS: { value: GroupBy; label: string }[] = [
  { value: "none", label: "None" },
  { value: "lead", label: "Lead" },
];

const num = (n: number) => n.toLocaleString("en-US");
const leadOf = (p: ProjectRow) => p.lead ?? "No lead";
const isBillable = (p: ProjectRow) => p.billableHours > 0;

const HEAD = "px-0 text-left text-[13px] font-medium text-white";

/** A number in the table with its unit in the muted smaller type, e.g. "1,739 hrs". */
function Amount({ value, unit }: { value: number; unit: string }) {
  return (
    <>
      <span className="text-sm font-medium text-ink">{num(value)}</span>{" "}
      <span className="text-[13px] text-body">{unit}</span>
    </>
  );
}

interface ProjectsTableProps {
  projects: ProjectRow[];
  /** Off on a division page, where every project's lead would be that division. */
  showLead?: boolean;
}

export function ProjectsTable({ projects, showLead = true }: ProjectsTableProps) {
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [groupBy, setGroupBy] = useState<GroupBy>("none");
  const [dir, setDir] = useState<1 | -1>(-1); // hours logged, biggest first
  const [pageSize, setPageSize] = useState(8);
  const [page, setPage] = useState(0);
  const { collapsed, toggle } = useCollapsedGroups();
  // The detail page opens on the same period as this list.
  const period = useSearchParams().toString();
  const href = (p: ProjectRow) => `/projects/${encodeURIComponent(p.name)}${period ? `?${period}` : ""}`;

  const billableCount = projects.filter(isBillable).length;
  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "all", label: "All", count: projects.length },
    { id: "billable", label: "Billable", count: billableCount },
    { id: "non-billable", label: "Non-billable", count: projects.length - billableCount },
  ];

  const query = search.trim().toLowerCase();
  const rows = projects
    .filter((p) => (tab === "all" ? true : tab === "billable" ? isBillable(p) : !isBillable(p)))
    .filter((p) => !query || [p.name, showLead ? p.lead : null].some((v) => v?.toLowerCase().includes(query)))
    .sort(
      (a, b) =>
        (groupBy === "none" ? 0 : leadOf(a).localeCompare(leadOf(b))) ||
        (a.hours - b.hours) * dir ||
        a.name.localeCompare(b.name),
    );

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const visible = rows.slice(current * pageSize, (current + 1) * pageSize);
  const reset = () => setPage(0);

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
                reset();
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
            aria-label="Search projects"
            placeholder="Search projects"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              reset();
            }}
            className="h-[30px] w-[240px] max-w-full border-b border-[var(--color-line-input)] bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted focus:border-ink"
          />
          {showLead && (
            <PillSelect
              label="Group by"
              value={groupBy}
              options={GROUP_OPTIONS}
              onChange={(v) => {
                setGroupBy(v);
                reset();
              }}
            />
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] table-fixed border-collapse">
          <thead>
            <tr className="h-11 bg-head">
              <th scope="col" className={cn(HEAD, "w-[360px] pl-5")}>
                Project
              </th>
              <th scope="col" className={cn(HEAD, "w-[190px]")} aria-sort={dir === 1 ? "ascending" : "descending"}>
                <button
                  type="button"
                  onClick={() => {
                    setDir(dir === 1 ? -1 : 1);
                    reset();
                  }}
                  className="flex items-center gap-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Hours logged
                  <SortArrows className="text-white" active={dir === 1 ? "asc" : "desc"} />
                </button>
              </th>
              <th scope="col" className={cn(HEAD, "w-[190px]")}>
                Billable
              </th>
              <th scope="col" className={cn(HEAD, "w-[190px]")}>
                People
              </th>
              <th scope="col" className={cn(HEAD, "w-[190px]")}>
                Share of total
              </th>
              <th scope="col">
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={6}>
                  <EmptyState
                    icon={SearchX}
                    title="No projects found"
                    description="Try a different filter, search or week."
                    className="py-10"
                  />
                </td>
              </tr>
            )}
            {visible.map((p, i) => {
              const group = groupBy === "lead" ? leadOf(p) : null;
              const newGroup = group !== null && (i === 0 || group !== leadOf(visible[i - 1]));
              const open = group === null || !collapsed.has(group);
              const members = group === null ? [] : rows.filter((r) => leadOf(r) === group);
              return (
                <Fragment key={p.name}>
                  {newGroup && (
                    <GroupHeaderRow
                      name={group}
                      count={`· ${members.length} ${members.length === 1 ? "project" : "projects"}`}
                      open={open}
                      onToggle={() => toggle(group)}
                      span={1}
                      cells={[
                        <GroupHours value={members.reduce((sum, m) => sum + m.hours, 0)} />,
                        <GroupHours value={members.reduce((sum, m) => sum + m.billableHours, 0)} />,
                        null, // people: a person on two projects would count twice
                        `${members.reduce((sum, m) => sum + m.share, 0)}%`,
                        null,
                      ]}
                    />
                  )}
                  {open && (
                  <tr className="h-16 border-t border-line">
                    <td className="overflow-hidden pl-5">
                      <Link href={href(p)} className="block outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                        <p className="truncate text-sm font-medium text-ink">{p.name}</p>
                      </Link>
                      {showLead && <p className="truncate text-[13px] font-light text-ink-muted">Lead: {leadOf(p)}</p>}
                    </td>
                    <td className="whitespace-nowrap">
                      <Amount value={p.hours} unit="hrs" />
                    </td>
                    <td className="whitespace-nowrap">
                      <Amount value={p.billableHours} unit="hrs" />
                    </td>
                    <td className="whitespace-nowrap">
                      <Amount value={p.people} unit={p.people === 1 ? "person" : "people"} />
                    </td>
                    <td className="text-sm font-medium text-ink">{p.share}%</td>
                    <td className="pr-5">
                      <Link href={href(p)} tabIndex={-1} aria-hidden className="ml-auto block w-fit">
                        <ChevronRight className="text-ink-muted" />
                      </Link>
                    </td>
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
