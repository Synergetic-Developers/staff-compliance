import type { ReactNode } from "react";
import { ClockGlyph, FolderGlyph, PeopleGlyph, TargetGlyph } from "@/components/icons/figma";
import { periodName, type Period } from "@/lib/period";
import type { ProjectsSummary as Summary } from "@/lib/projects";

const num = (n: number) => n.toLocaleString("en-US");

interface StatProps {
  icon: ReactNode;
  label: string;
  value: number | string;
  unit: string;
  sub: ReactNode;
}

export function Stat({ icon, label, value, unit, sub }: StatProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2.5 px-4 pb-[22px] pt-5 md:px-6">
      <div className="flex items-center gap-2">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-chip text-[#2b2b28]">
          {icon}
        </span>
        <p className="text-sm font-medium leading-[normal] text-ink">{label}</p>
      </div>
      <p className="flex items-baseline gap-1.5 whitespace-nowrap leading-[normal]">
        <span className="text-[38px] font-light tracking-[-1px] text-ink">{typeof value === "number" ? num(value) : value}</span>
        <span className="text-[13px] text-body">{unit}</span>
      </p>
      <p className="text-[13px] leading-[normal] text-ink-muted">{sub}</p>
    </div>
  );
}

interface ProjectsSummaryProps {
  summary: Summary;
  period: Period;
}

/** The four-stat strip under the page title. */
export function ProjectsSummary({ summary: s, period }: ProjectsSummaryProps) {
  const when = `logged hours ${period.mode === "day" ? "on" : "in"} ${periodName(period)}`;
  return (
    <section
      aria-label="Summary"
      className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line bg-canvas md:flex-row md:divide-x md:divide-y-0"
    >
      <Stat
        icon={<ClockGlyph />}
        label="Total hours logged"
        value={s.hours}
        unit="hrs"
        sub={`of ${num(s.expectedHours)} expected hours`}
      />
      <Stat
        icon={<TargetGlyph />}
        label="Billable hours"
        value={s.billableHours}
        unit="hrs"
        sub={`${s.billablePercent}% of hours logged`}
      />
      <Stat
        icon={<PeopleGlyph />}
        label="People who logged"
        value={s.peopleLogged}
        unit={`of ${num(s.staff)} staff`}
        sub={when}
      />
      <Stat
        icon={<FolderGlyph />}
        label="Projects with hours"
        value={s.projectsWithHours}
        unit={`of ${num(s.projects)} projects`}
        sub={when}
      />
    </section>
  );
}
