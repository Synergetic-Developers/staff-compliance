import { TrendingUp } from "@/components/icons/figma";
import { SectionTitle } from "@/components/overview/SectionTitle";
import type { TrendPoint } from "@/lib/dashboard";
import { isoWeekNumber } from "@/lib/overview";
import { cn } from "@/lib/utils";

type Series = "thisYear" | "lastYear";

const STEP = 25;
const LEGEND: { key: Series; label: string; dot: string }[] = [
  { key: "thisYear", label: "This year", dot: "bg-brand" },
  { key: "lastYear", label: "Last year", dot: "bg-bar-high" },
];

interface TrendCardProps {
  trend: TrendPoint[];
}

export function TrendCard({ trend }: TrendCardProps) {
  const values = trend.flatMap((p) => [p.thisYear, p.lastYear]).filter((v): v is number => v !== null);
  // The Figma axis runs 50–100%; drop the floor only when a week falls below it.
  const floor = Math.floor(Math.min(50, ...values) / STEP) * STEP;
  const ticks = Array.from({ length: (100 - floor) / STEP + 1 }, (_, i) => 100 - i * STEP);
  const x = (i: number) => (trend.length > 1 ? (i / (trend.length - 1)) * 100 : 50);
  const y = (v: number) => ((100 - v) / (100 - floor)) * 100;

  // One path per series; a week with no data breaks the line instead of drawing to zero.
  const path = (key: Series) =>
    trend
      .map((p, i) => (p[key] === null ? null : `${i > 0 && trend[i - 1][key] !== null ? "L" : "M"}${x(i)} ${y(p[key]!)}`))
      .filter(Boolean)
      .join(" ");

  const last = trend[trend.length - 1];
  const summary = last
    ? `Compliance over the last ${trend.length} weeks. Latest week ${last.thisYear ?? "no data"}%, same week last year ${last.lastYear ?? "no data"}%.`
    : "No trend data";

  return (
    <section className="rounded-xl border border-line bg-canvas px-[19px] py-[15px]">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <SectionTitle icon={TrendingUp}>Compliance trend</SectionTitle>

        <div className="flex items-center gap-5 text-[13px] leading-[normal] text-body">
          {LEGEND.map(({ key, label, dot }) => (
            <span key={key} className="flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full", dot)} />
              {label}
            </span>
          ))}
        </div>
      </div>

      <div role="img" aria-label={summary} className="relative mb-8 ml-10 mr-3 mt-12 h-[112px] sm:ml-[40px]">
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 border-t border-line" style={{ top: `${y(t)}%` }}>
            <span className="absolute right-full top-0 -translate-y-1/2 pr-3 text-[13px] leading-[normal] text-body">
              {t}%
            </span>
          </div>
        ))}

        <svg className="absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <path d={path("lastYear")} fill="none" stroke="var(--color-bar-high)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          <path d={path("thisYear")} fill="none" stroke="var(--color-brand)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>

        {trend.map((p, i) =>
          p.thisYear === null ? null : (
            <span
              key={p.week}
              aria-hidden
              className={cn(
                "absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand ring-2 ring-canvas",
                i === trend.length - 1 ? "size-2.5" : "size-1.5",
              )}
              style={{ left: `${x(i)}%`, top: `${y(p.thisYear)}%` }}
            />
          ),
        )}

        {trend.map((p, i) => (
          <span
            key={p.week}
            aria-hidden
            className={cn(
              "absolute top-full mt-2.5 w-10 -translate-x-1/2 text-center text-[13px] leading-[normal]",
              i === trend.length - 1 ? "font-medium text-ink" : "text-body",
              i % 2 === 0 && "max-sm:hidden", // narrow screens: every other week, the latest always
            )}
            style={{ left: `${x(i)}%` }}
          >
            W{isoWeekNumber(p.week)}
          </span>
        ))}
      </div>
    </section>
  );
}
