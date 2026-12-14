"use client";

import { useSearchParams } from "next/navigation";
import { Users } from "lucide-react";
import { ApiError } from "@/api/client";
import {
  ClockGlyph,
  Folder,
  PeopleGlyph,
  PieGlyph,
  TargetGlyph,
  TrendingUp,
} from "@/components/icons/figma";
import { SectionTitle } from "@/components/overview/SectionTitle";
import { ProjectHoursChart } from "@/components/projects/ProjectHoursChart";
import { Stat } from "@/components/projects/ProjectsSummary";
import { ProjectStaffTable } from "@/components/projects/ProjectStaffTable";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { PeriodHeader } from "@/components/shared/PeriodHeader";
import { Button } from "@/components/ui/button";
import { useProject } from "@/hooks/queries/use-project";
import { usePeriodParams } from "@/hooks/use-period-params";
import { PREVIOUS_LABEL } from "@/lib/period";

const num = (n: number) => n.toLocaleString("en-US");

interface ProjectDetailPageProps {
  name: string;
}

export function ProjectDetailPage({ name }: ProjectDetailPageProps) {
  const { params } = usePeriodParams();
  const query = useSearchParams().toString();
  const { data, isPending, isPlaceholderData, error, refetch } = useProject(name, params);

  if (isPending) return <PageSkeleton label="Loading project" heights={[120, 240, 420]} breadcrumb />;

  if (!data) {
    const known = error instanceof ApiError && [403, 404].includes(error.status);
    return (
      <EmptyState
        icon={Users}
        title="Project unavailable"
        description={known ? error.message : "We couldn't load this project."}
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

  const { summary: s, period } = data;
  const change = s.hoursChange;
  const since = PREVIOUS_LABEL[period.mode];

  return (
    <div className="flex flex-col gap-7">
      <PeriodHeader
        title={data.name}
        icon={<Folder />}
        crumbs={[{ label: "Projects", href: `/projects${query ? `?${query}` : ""}` }, { label: data.name }]}
        crumbTone="plain"
        period={period}
        bounds={data.bounds}
      />

      <div className={`space-y-8 transition-opacity ${isPlaceholderData ? "opacity-60" : ""}`}>
        <section
          aria-label="Summary"
          className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line bg-canvas md:flex-row md:divide-x md:divide-y-0"
        >
          <Stat
            icon={<ClockGlyph />}
            label="Hours logged"
            value={s.hours}
            unit="hrs"
            sub={
              change === 0 ? (
                `No change vs ${since}`
              ) : (
                <span className={change > 0 ? "text-delta" : "text-low"}>
                  {change > 0 ? "+" : "−"}
                  {num(Math.abs(change))} hrs vs {since}
                </span>
              )
            }
          />
          <Stat
            icon={<TargetGlyph />}
            label="Billable hours"
            value={s.billableHours}
            unit="hrs"
            sub={`${s.billablePercent}% of project hours`}
          />
          <Stat
            icon={<PeopleGlyph />}
            label="People who logged"
            value={s.peopleLogged}
            unit={`of ${num(s.staff)} staff`}
            sub="logged on this project"
          />
          <Stat
            icon={<PieGlyph />}
            label="Share of total hours"
            value={`${s.sharePercent}%`}
            unit="of all hours"
            sub={`${num(s.hours)} of ${num(s.totalHours)} hrs`}
          />
        </section>

        <div className="grid gap-6 lg:grid-cols-[5fr_9fr]">
          <ProjectHoursChart title={data.byDay.title} icon={ClockGlyph} buckets={data.byDay.buckets} emphasis="peak" size="narrow" />
          <ProjectHoursChart title="Hours logged by week" icon={TrendingUp} buckets={data.byWeek} emphasis="last" size="wide" />
        </div>

        <section>
          <SectionTitle icon={PeopleGlyph}>Staff</SectionTitle>
          <div className="mt-4">
            <ProjectStaffTable people={data.people} />
          </div>
        </section>
      </div>
    </div>
  );
}
