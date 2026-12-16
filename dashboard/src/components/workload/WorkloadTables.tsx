"use client";

import { Fragment } from "react";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { BarChart, UsersSmall } from "@/components/icons/figma";
import { Pager } from "@/components/overview/Pager";
import { PillSelect } from "@/components/overview/PillSelect";
import { SectionTitle } from "@/components/overview/SectionTitle";
import { DownloadButton } from "@/components/shared/DownloadButton";
import { EmptyState } from "@/components/shared/EmptyState";
import { FilterHeader } from "@/components/shared/FilterHeader";
import { STICKY_FIRST } from "@/components/projects/ProjectsTable";
import { GroupHeaderRow, useCollapsedGroups } from "@/components/shared/GroupHeaderRow";
import { usePersistedState } from "@/hooks/use-persisted-state";
import { cn } from "@/lib/utils";
import { GROUP_KEYS, type GroupKey, type WatchRow, type WorkloadGroup, type WorkloadResponse } from "@/lib/workload";

const GROUP_LABEL: Record<GroupKey, string> = {
  division: "Division",
  executingDivision: "Executing division",
  department: "Department",
  dutyStation: "Duty station",
  subsidiary: "Subsidiary",
};

/** Share of a group overloaded at or above which its count turns red (Figma: 10.7% red, 9.1% not). */
const ALERT_SHARE = 10;

const UNIT_TITLE = { day: "Day", week: "Week", month: "Month" } as const;

const HEAD = "text-left text-[14px] font-medium text-white";
const num = (n: number) => n.toLocaleString("en-US");

function Amount({ value, unit, className }: { value: string | number; unit: string; className?: string }) {
  return (
    <span className="whitespace-nowrap">
      <span className={cn("text-sm font-medium text-ink", className)}>{value}</span>{" "}
      <span className="text-[13px] text-body">{unit}</span>
    </span>
  );
}

function Overloaded({ g }: { g: WorkloadGroup }) {
  if (g.overloaded === 0) return <span className="text-sm text-ink-muted">—</span>;
  const share = Math.round((g.overloaded / g.staff) * 1000) / 10;
  const alert = share >= ALERT_SHARE;
  return (
    <span className={cn("flex items-baseline gap-1.5 whitespace-nowrap", alert ? "text-low" : "text-body")}>
      <span className={cn("text-sm font-medium", !alert && "text-ink")}>{g.overloaded}</span>
      <span className="text-[14px]">
        of {num(g.staff)} · {share}%
      </span>
    </span>
  );
}

export function GroupTable({ data }: { data: WorkloadResponse }) {
  const [key, setKey] = usePersistedState<GroupKey>("group:key", "division");
  const groups = data.groups[key];
  const withLead = key === "division";

  const row = (g: WorkloadGroup, total = false) => (
    <tr key={g.name} className={cn("border-t border-line", total ? "h-12 bg-field" : "h-[52px] bg-canvas")}>
      <td className="truncate pl-5 pr-2 text-sm font-medium text-ink">{g.name}</td>
      {withLead && <td className="truncate pr-2 text-sm text-body">{g.lead ?? ""}</td>}
      <td className="text-sm font-medium text-ink">{num(g.staff)}</td>
      <td>
        <Amount value={g.avgHours.toFixed(1)} unit="hrs" />
      </td>
      <td>
        <Amount value={num(g.overtimeHours)} unit="hrs" />
      </td>
      <td className="pr-5">
        <Overloaded g={g} />
      </td>
    </tr>
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle icon={BarChart}>Workload by {GROUP_LABEL[key].toLowerCase()}</SectionTitle>
        <PillSelect
          label="Group by"
          value={key}
          options={GROUP_KEYS.map((k) => ({ value: k, label: GROUP_LABEL[k] }))}
          onChange={setKey}
        />
      </div>

      <div className={cn("overflow-x-auto", STICKY_FIRST)}>
        <table className="w-full min-w-[860px] table-fixed border-collapse">
          <thead>
            <tr className="h-11 bg-head">
              {/* Shares of the full width, so the columns spread evenly instead of the last one taking the slack. */}
              <th scope="col" className={cn(HEAD, "pl-5 max-md:w-[160px]", withLead ? "w-[26%]" : "w-[32%]")}>
                {GROUP_LABEL[key]}
              </th>
              {withLead && (
                <th scope="col" className={cn(HEAD, "w-[20%]")}>
                  Division lead
                </th>
              )}
              <th scope="col" className={cn(HEAD, withLead ? "w-[10%]" : "w-[14%]")}>
                Staff
              </th>
              <th scope="col" className={cn(HEAD, withLead ? "w-[15%]" : "w-[18%]")}>
                Avg hours per person
              </th>
              <th scope="col" className={cn(HEAD, withLead ? "w-[13%]" : "w-[18%]")}>
                Overtime hours
              </th>
              <th scope="col" className={cn(HEAD, "pr-5", withLead ? "w-[16%]" : "w-[18%]")}>
                Overloaded staff
              </th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => row(g))}
            {row(data.total, true)}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function TwoLine({ top, bottom }: { top: string; bottom: string | null }) {
  return (
    <>
      <p className="truncate text-sm font-medium text-ink">{top}</p>
      {bottom && <p className="truncate text-[13px] font-light text-ink-muted">{bottom}</p>}
    </>
  );
}

type GroupBy = "none" | "division" | "department";

const WATCH_GROUPS: { value: GroupBy; label: string }[] = [
  { value: "none", label: "None" },
  { value: "division", label: "Division" },
  { value: "department", label: "Department" },
];

const groupLabel = (r: WatchRow, by: Exclude<GroupBy, "none">) =>
  by === "division" ? (r.division ?? "No division") : (r.department ?? "No department");

/** The distinct names, A to Z, as [id, name] pairs for a filter menu (a name is its own id). */
const namesOf = (values: (string | null)[]) =>
  [...new Set(values.filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b)).map((v) => [v, v] as const);

export function WatchTable({ data }: { data: WorkloadResponse }) {
  const [pageSize, setPageSize] = usePersistedState("watch:pageSize", 8);
  const [page, setPage] = usePersistedState("watch:page", 0);
  const [groupBy, setGroupBy] = usePersistedState<GroupBy>("watch:groupBy", "none");
  const [division, setDivision] = usePersistedState("watch:division", "all");
  const [department, setDepartment] = usePersistedState("watch:department", "all");
  const { collapsed, toggle } = useCollapsedGroups();

  const all = data.watch;
  const divisions = namesOf(all.map((r) => r.division));
  const departments = namesOf(all.map((r) => r.department));
  // Sorting is stable, so within a group the rows keep the server's order (most periods over first).
  const rows = all
    .filter((r) => division === "all" || r.division === division)
    .filter((r) => department === "all" || r.department === department)
    .sort((a, b) => (groupBy === "none" ? 0 : groupLabel(a, groupBy).localeCompare(groupLabel(b, groupBy))));

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const visible = rows.slice(current * pageSize, (current + 1) * pageSize);
  const href = (r: WatchRow) => `/overview/staff/${r.id}?mode=${data.period.mode}&date=${data.period.from}`;
  const unit = data.period.mode;

  // Same header as every other column; a menu only when there is more than one thing to filter to.
  const filterHeader = (
    label: string,
    plural: string,
    options: (readonly [string, string])[],
    value: string,
    onChange: (value: string) => void,
    width: string,
  ) =>
    options.length > 1 ? (
      <FilterHeader
        label={label}
        plural={plural}
        options={options}
        value={value}
        className={cn(HEAD, width)}
        onChange={(v) => {
          onChange(v);
          setPage(0);
        }}
      />
    ) : (
      <th scope="col" className={cn(HEAD, width)}>
        {label}
      </th>
    );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle icon={UsersSmall}>Staff to watch</SectionTitle>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          {all.length === 0 && (
            <p className="text-[13px] text-ink-muted">Nobody logged {data.overloadHours}+ hrs in this {unit}</p>
          )}
          {all.length > 0 && (
            <PillSelect
              label="Group by"
              value={groupBy}
              options={WATCH_GROUPS}
              onChange={(v) => {
                setGroupBy(v);
                setPage(0);
              }}
            />
          )}
          {all.length > 0 && (
            <DownloadButton
              filename="staff-to-watch"
              count={rows.length}
              build={() => ({
                header: ["Name", "Title", "Division", "Department", `Hours this ${unit}`, `${UNIT_TITLE[unit]}s over ${data.overloadHours} hrs`, "Status"],
                rows: rows.map((r) => [r.name, r.title, r.division, r.department, r.hours, r.periodsOver, r.status]),
              })}
            />
          )}
        </div>
      </div>

      {all.length > 0 && (
        <div>
          <div className={cn("overflow-x-auto", STICKY_FIRST)}>
            <table className="w-full min-w-[1000px] table-fixed border-collapse">
              <thead>
                <tr className="h-11 bg-head">
                  <th scope="col" className={cn(HEAD, "w-[22%] pl-5 max-md:w-[160px]")}>Name</th>
                  {filterHeader("Division", "divisions", divisions, division, setDivision, "w-[20%]")}
                  {filterHeader("Department", "departments", departments, department, setDepartment, "w-[20%]")}
                  <th scope="col" className={cn(HEAD, "w-[10%]")}>This {unit}</th>
                  <th scope="col" className={cn(HEAD, "w-[14%]")}>{UNIT_TITLE[unit]}s over {data.overloadHours} hrs</th>
                  <th scope="col" className={cn(HEAD, "pr-5")}>Last 4 {unit}s</th>
                </tr>
              </thead>
              <tbody>
                {visible.length === 0 && (
                  <tr>
                    <td colSpan={6} className="!static">
                      <div className="sticky left-0 w-[calc(100vw-2rem)] md:w-auto">
                        <EmptyState
                          icon={SearchX}
                          title="No staff found"
                          description="Try a different division or department."
                          className="py-10"
                        />
                      </div>
                    </td>
                  </tr>
                )}
                {visible.map((r, i) => {
                  const by = groupBy === "none" ? null : groupBy;
                  const label = by && groupLabel(r, by);
                  const newGroup = by !== null && (i === 0 || label !== groupLabel(visible[i - 1], by));
                  const open = label === null || !collapsed.has(label);
                  // A group header totals the whole group, not just the rows on this page.
                  const members = by ? rows.filter((m) => groupLabel(m, by) === label) : [];
                  const average = members.length ? Math.round(members.reduce((sum, m) => sum + m.hours, 0) / members.length) : 0;
                  return (
                    <Fragment key={r.id}>
                      {newGroup && label !== null && (
                        <GroupHeaderRow
                          name={label}
                          count={`· ${members.length} staff`}
                          open={open}
                          onToggle={() => toggle(label)}
                          span={3}
                          cells={[`${average} hrs avg`, null, null]}
                        />
                      )}
                      {open && (
                        <tr className="h-[60px] border-t border-line bg-canvas">
                          <td className="overflow-hidden pl-5 pr-2">
                            <Link href={href(r)} className="block outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                              <TwoLine top={r.name} bottom={r.title} />
                            </Link>
                          </td>
                          <td className="truncate pr-2 text-sm text-body">{r.division ?? "—"}</td>
                          <td className="truncate pr-2 text-sm text-body">{r.department ?? "—"}</td>
                          <td>
                            <Amount value={Math.round(r.hours)} unit="hrs" className="text-low" />
                          </td>
                          <td>
                            <Amount value={r.periodsOver} unit={r.periodsOver === 1 ? unit : `${unit}s`} />
                          </td>
                          <td className="whitespace-nowrap pr-5 text-sm text-body">{r.lastPeriods.join(" · ")}</td>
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
            summary={`Showing ${visible.length} of ${rows.length} overloaded staff`}
          />
        </div>
      )}
    </section>
  );
}
