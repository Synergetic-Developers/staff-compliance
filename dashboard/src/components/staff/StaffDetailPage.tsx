"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FolderOpen, Users } from "lucide-react";
import { ApiError } from "@/api/client";
import { TrendCard } from "@/components/dashboard/TrendCard";
import { ClockGlyph, FolderGlyph, PieGlyph, TargetGlyph } from "@/components/icons/figma";
import { SectionTitle } from "@/components/overview/SectionTitle";
import { Stat } from "@/components/projects/ProjectsSummary";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { PeriodHeader } from "@/components/shared/PeriodHeader";
import { Button } from "@/components/ui/button";
import { useStaffMember } from "@/hooks/queries/use-staff-member";
import { usePeriodParams } from "@/hooks/use-period-params";
import { PREVIOUS_LABEL } from "@/lib/period";
import type { StaffDetailResponse, StaffProject } from "@/lib/staff-detail";
import { cn } from "@/lib/utils";

const num = (n: number) => n.toLocaleString("en-US");
const round1 = (n: number) => Math.round(n * 10) / 10;
const plural = (n: number, word: string) => `${num(n)} ${word}${n === 1 ? "" : "s"}`;

/** A number with its unit in the muted smaller type ("3.5 hrs"), or a dash for nothing. */
function Amount({ value }: { value: number }) {
  if (value === 0) return <span className="text-sm text-ink-muted">—</span>;
  return (
    <>
      <span className="text-sm font-medium text-ink">{num(value)}</span>{" "}
      <span className="text-[13px] text-body">{value === 1 ? "hr" : "hrs"}</span>
    </>
  );
}

function BillableCard({ data }: { data: StaffDetailResponse }) {
  const nonBillable = round1(data.hours - data.billableHours);
  const R = 42;
  const arc = 2 * Math.PI * R;
  const legend = [
    { label: "Billable", hours: data.billableHours, dot: "bg-brand" },
    { label: "Non-billable", hours: nonBillable, dot: "bg-bar-high" },
  ];
  return (
    <section className="flex min-h-[240px] flex-col rounded-xl border border-line bg-canvas px-[19px] py-[15px]">
      <SectionTitle icon={PieGlyph} className="font-semibold">
        Billable vs non-billable
      </SectionTitle>
      <div className="flex flex-1 flex-wrap items-center justify-center gap-x-8 gap-y-5 py-4 sm:justify-start">
        <div
          role="img"
          aria-label={`${data.billablePercent}% billable: ${data.billableHours} of ${data.hours} hrs`}
          className="relative size-[150px] shrink-0"
        >
          <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
            <circle cx="50" cy="50" r={R} fill="none" strokeWidth="10" stroke={data.hours > 0 ? "var(--color-bar-high)" : "var(--color-line)"} />
            {data.billableHours > 0 && (
              <circle
                cx="50"
                cy="50"
                r={R}
                fill="none"
                strokeWidth="10"
                stroke="var(--color-brand)"
                strokeDasharray={`${(data.billablePercent / 100) * arc} ${arc}`}
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center leading-[normal]">
            <span className="text-[28px] font-light tracking-[-1px] text-ink">{data.billablePercent}%</span>
            <span className="text-xs text-body">billable</span>
          </div>
        </div>
        <ul className="flex min-w-[min(160px,100%)] flex-1 flex-col gap-3 text-[14px]">
          {legend.map((l) => (
            <li key={l.label} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-2 font-medium text-ink">
                <span className={cn("size-2 rounded-full", l.dot)} />
                {l.label}
              </span>
              <span className="whitespace-nowrap">
                <Amount value={l.hours} />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const HEAD = "px-0 text-left text-[14px] font-medium text-white";

function ProjectsTable({ projects, data, query }: { projects: StaffProject[]; data: StaffDetailResponse; query: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] table-fixed border-collapse">
        <thead>
          <tr className="h-11 bg-head">
            <th scope="col" className={cn(HEAD, "sticky left-0 z-10 w-[180px] bg-head pl-5 md:w-[340px]")}>Project</th>
            <th scope="col" className={HEAD}>Hours logged</th>
            <th scope="col" className={HEAD}>Billable</th>
            <th scope="col" className={HEAD}>Non-billable</th>
            <th scope="col" className={HEAD}>Share of {data.period.mode}</th>
          </tr>
        </thead>
        <tbody>
          {projects.length === 0 && (
            <tr>
              <td colSpan={5}>
                <EmptyState icon={FolderOpen} title="No hours logged" description="Nothing was logged in this period." className="py-10" />
              </td>
            </tr>
          )}
          {projects.map((p) => (
            <tr key={p.name} className="h-14 border-t border-line">
              <td className="sticky left-0 z-10 overflow-hidden bg-canvas pl-5 pr-4">
                <Link
                  href={`/projects/${encodeURIComponent(p.name)}${query ? `?${query}` : ""}`}
                  className="block truncate py-4 text-sm font-medium text-ink outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {p.name}
                </Link>
              </td>
              <td className="whitespace-nowrap"><Amount value={p.hours} /></td>
              <td className="whitespace-nowrap"><Amount value={p.billableHours} /></td>
              <td className="whitespace-nowrap"><Amount value={p.nonBillableHours} /></td>
              <td className="text-sm font-medium text-ink">{p.share}%</td>
            </tr>
          ))}
          {projects.length > 0 && (
            <tr className="h-12 bg-field">
              <th scope="row" className="sticky left-0 z-10 bg-field pl-5 text-left text-sm font-medium text-ink">Total</th>
              <td className="whitespace-nowrap"><Amount value={data.hours} /></td>
              <td className="whitespace-nowrap"><Amount value={data.billableHours} /></td>
              <td className="whitespace-nowrap"><Amount value={round1(data.hours - data.billableHours)} /></td>
              <td className="text-sm font-medium text-ink">100%</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

interface StaffDetailPageProps {
  id: number;
}

export function StaffDetailPage({ id }: StaffDetailPageProps) {
  const { params } = usePeriodParams();
  const query = useSearchParams().toString();
  const { data, isPending, isPlaceholderData, error, refetch } = useStaffMember(id, params);

  if (isPending) return <PageSkeleton label="Loading staff member" heights={[120, 240, 420]} breadcrumb />;

  if (!data) {
    const known = error instanceof ApiError && [400, 403, 404].includes(error.status);
    return (
      <EmptyState
        icon={Users}
        title="Staff member unavailable"
        description={known ? error.message : "We couldn't load this staff member."}
        action={
          known ? undefined : (
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Try again
            </Button>
          )
        }
      />
    );
  }

  const { person, period } = data;
  const since = PREVIOUS_LABEL[period.mode];
  const gap = round1(data.hours - data.expectedHours);
  const change = data.compliance - data.previousCompliance;
  const billableProjects = data.projects.filter((p) => p.billableHours > 0).length;
  const meta = [
    { label: "Role", value: person.title },
    { label: "Division", value: person.divisionName },
    { label: "Department", value: person.departmentName },
  ];

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-6">
        <PeriodHeader
          title={person.name}
          crumbs={[{ label: "All staff", href: `/overview${query ? `?${query}` : ""}` }, { label: person.name }]}
          crumbTone="plain"
          period={period}
          bounds={data.bounds}
        />
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm leading-[normal] sm:flex sm:flex-wrap sm:gap-x-12 sm:gap-y-3">
          {meta.map((m) => (
            <div key={m.label} className="flex min-w-0 flex-col gap-1.5">
              <dt className="text-[13px] text-body">{m.label}</dt>
              <dd className="break-words font-medium text-ink">{m.value ?? "—"}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className={`space-y-8 transition-opacity ${isPlaceholderData ? "opacity-60" : ""}`}>
        <section
          aria-label="Summary"
          className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line bg-canvas md:flex-row md:divide-x md:divide-y-0"
        >
          <Stat
            icon={<ClockGlyph />}
            label="Hours logged"
            value={data.hours}
            unit={`of ${num(data.expectedHours)} hrs`}
            sub={gap === 0 ? "On expected hours" : `${plural(Math.abs(gap), "hr")} ${gap < 0 ? "under" : "over"} expected`}
          />
          <Stat
            icon={<TargetGlyph />}
            label="Compliance"
            value={`${data.compliance}%`}
            unit="of expected hours"
            sub={
              change === 0 ? (
                `No change vs ${since}`
              ) : (
                <span className={change > 0 ? "text-delta" : "text-low"}>
                  {change > 0 ? "+" : "−"}
                  {plural(Math.abs(change), "pt")} vs {since}
                </span>
              )
            }
          />
          <Stat
            icon={<PieGlyph />}
            label="Billable hours"
            value={data.billableHours}
            unit="hrs"
            sub={`${data.billablePercent}% of logged hours`}
          />
          <Stat
            icon={<FolderGlyph />}
            label="Projects worked on"
            value={data.projects.length}
            unit={data.projects.length === 1 ? "project" : "projects"}
            sub={`${num(billableProjects)} billable · ${num(data.projects.length - billableProjects)} internal`}
          />
        </section>

        <div className="grid gap-6 lg:grid-cols-[9fr_5fr]">
          <TrendCard trend={data.trend} mode={data.period.mode} labels={{ thisYear: person.name, lastYear: "Organisation" }} />
          <BillableCard data={data} />
        </div>

        <section>
          <SectionTitle icon={FolderGlyph}>Projects worked on</SectionTitle>
          <div className="mt-4">
            <ProjectsTable projects={data.projects} data={data} query={query} />
          </div>
        </section>
      </div>
    </div>
  );
}
