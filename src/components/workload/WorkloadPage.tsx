"use client";

import { Users } from "lucide-react";
import { ApiError } from "@/api/client";
import { BarChart, ClockGlyph, PeopleGlyph, PieGlyph, TargetGlyph, TrendingUp } from "@/components/icons/figma";
import { Stat } from "@/components/projects/ProjectsSummary";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { PeriodHeader } from "@/components/shared/PeriodHeader";
import { Button } from "@/components/ui/button";
import { WorkloadChart } from "@/components/workload/WorkloadChart";
import { GroupTable, WatchTable } from "@/components/workload/WorkloadTables";
import { useWorkload } from "@/hooks/queries/use-workload";
import { usePeriodParams } from "@/hooks/use-period-params";
import { periodName, PREVIOUS_LABEL } from "@/lib/period";
import { cn } from "@/lib/utils";
import { BURNOUT_PERIODS, type LoadBand, type WorkloadResponse } from "@/lib/workload";

const BAND_COLOUR: Record<LoadBand, string> = {
  under: "bg-bar-ok",
  within: "bg-bar-high",
  stretched: "bg-[#f0d49a]",
  over: "bg-bar-low",
};

const signed = (n: number, digits = 0) => `${n > 0 ? "+" : n < 0 ? "−" : "±"}${Math.abs(n).toFixed(digits)}`;

function Summary({ data: d }: { data: WorkloadResponse }) {
  const share = d.staff ? Math.round((d.overloaded / d.staff) * 1000) / 10 : 0;
  const vs = `vs ${PREVIOUS_LABEL[d.period.mode]}`;
  return (
    <section
      aria-label="Summary"
      className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line bg-canvas md:flex-row md:divide-x md:divide-y-0"
    >
      <Stat
        icon={<ClockGlyph />}
        label="Average hours per person"
        value={d.avgHours.toFixed(1)}
        unit={`of ${d.expectedHours} hrs expected`}
        sub={`${signed(d.avgHours - d.previousAvgHours, 1)} hrs ${vs}`}
      />
      <Stat
        icon={<PeopleGlyph />}
        label="Overloaded now"
        value={d.overloaded}
        unit="staff"
        sub={
          <span className={cn(d.overloaded > 0 && "text-low")}>
            {signed(d.overloaded - d.previousOverloaded)} {vs} · {share}% of staff
          </span>
        }
      />
      <Stat
        icon={<TargetGlyph />}
        label={`Over ${d.overloadHours} hrs for ${BURNOUT_PERIODS}+ ${d.period.mode}s`}
        value={d.burnout}
        unit="staff"
        sub={<span className={cn(d.burnout > 0 && "text-low")}>Burnout risk</span>}
      />
      <Stat
        icon={<PieGlyph />}
        label="Overtime hours"
        value={d.overtimeHours}
        unit="hrs"
        sub={`above expected ${d.period.mode === "day" ? "on" : "in"} ${periodName(d.period)}`}
      />
    </section>
  );
}

function OverloadInfo({ data: d }: { data: WorkloadResponse }) {
  const unit = d.period.mode;
  const row = (term: string, text: string) => (
    <p>
      <span className="font-medium text-ink">{term}</span> {text}
    </p>
  );
  return (
    <div className="space-y-2.5 p-2.5 text-[13px] leading-[1.45] text-body">
      <p className="font-medium text-ink">What overload means</p>
      <p>
        Overload is working well past a normal load. We measure it from the hours staff log in Kimai, compared with the {d.expectedHours} hrs
        expected in one {unit}.
      </p>
      {row("Within expected:", `up to ${d.expectedHours} hrs in the ${unit}.`)}
      {row("Stretched:", `${d.expectedHours}–${d.overloadHours} hrs. Over the norm, not yet a concern.`)}
      {row("Overloaded:", `${d.overloadHours}+ hrs in the ${unit}.`)}
      {row("Burnout risk:", `overloaded for ${BURNOUT_PERIODS} or more ${unit}s in a row, so the strain is building up.`)}
    </div>
  );
}

export function WorkloadPage() {
  const { params } = usePeriodParams();
  const { data, isPending, isPlaceholderData, error, refetch } = useWorkload(params);

  if (isPending) return <PageSkeleton label="Loading workload" heights={[120, 240, 420]} title="Workload" />;

  if (!data) {
    const message =
      error instanceof ApiError && [403, 404].includes(error.status) ? error.message : "We couldn't load the workload.";
    return (
      <EmptyState
        icon={Users}
        title="Workload unavailable"
        description={message}
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        }
      />
    );
  }

  const last = data.trend.length - 1;
  return (
    <div className="flex flex-col gap-8">
      <PeriodHeader
        title="Workload"
        info={{ label: "What overload means", content: <OverloadInfo data={data} /> }}
        period={data.period}
        bounds={data.bounds}
      />

      <div className={cn("flex flex-col gap-8 transition-opacity", isPlaceholderData && "opacity-60")}>
        <Summary data={data} />

        <div className="grid gap-6 lg:grid-cols-[756fr_420fr]">
          <WorkloadChart
            title={`Staff by hours logged · ${periodName(data.period)}`}
            icon={BarChart}
            legend={[
              { label: `Stretched, ${data.expectedHours}–${data.overloadHours} hrs`, colour: BAND_COLOUR.stretched },
              { label: `Overloaded, ${data.overloadHours}+ hrs`, colour: BAND_COLOUR.over },
            ]}
            bars={data.distribution.map((b) => ({
              label: b.label,
              value: b.count,
              colour: BAND_COLOUR[b.band],
              alert: b.band === "over",
            }))}
          />
          <WorkloadChart
            title={`Overloaded staff · last ${data.trend.length} ${data.period.mode}s`}
            icon={TrendingUp}
            legend={[]}
            sparse
            bars={data.trend.map((t, i) => ({
              label: t.label,
              value: t.count,
              colour: i === last ? "bg-low" : BAND_COLOUR.over,
              alert: true,
              tooltip: periodName({ ...data.period, from: t.from }), // only `mode` and `from` are read
            }))}
          />
        </div>

        <GroupTable data={data} />
        <WatchTable data={data} />
      </div>
    </div>
  );
}
