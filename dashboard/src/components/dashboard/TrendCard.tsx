"use client";

import { TrendingUp } from "@/components/icons/figma";
import { SectionTitle } from "@/components/overview/SectionTitle";
import { useActivePoint } from "@/components/overview/use-active-point";
import type { TrendPoint } from "@/lib/dashboard";
import type { PeriodMode } from "@/lib/period";
import { cn } from "@/lib/utils";

type Series = "thisYear" | "lastYear";

const STEP = 25;
const DOTS: Record<Series, string> = { thisYear: "bg-brand", lastYear: "bg-bar-high" };

interface TrendCardProps {
  trend: TrendPoint[];
  /** What one point is: the trend steps by the selected period's mode. */
  mode: PeriodMode;
  /** Legend for the dark and light lines; the staff page compares a person with the organisation. */
  labels?: Record<Series, string>;
}

export function TrendCard({ trend, mode, labels = { thisYear: "This year", lastYear: "Last year" } }: TrendCardProps) {
  const { active, ref, pin } = useActivePoint();
  const values = trend.flatMap((p) => [p.thisYear, p.lastYear]).filter((v): v is number => v !== null);
  // The Figma axis runs 50–100%; drop the floor only when a point falls below it.
  const floor = Math.floor(Math.min(50, ...values) / STEP) * STEP;
  const ticks = Array.from({ length: (100 - floor) / STEP + 1 }, (_, i) => 100 - i * STEP);
  const x = (i: number) => (trend.length > 1 ? (i / (trend.length - 1)) * 100 : 50);
  const y = (v: number) => ((100 - v) / (100 - floor)) * 100;

  // One smooth path per series (Catmull-Rom as cubic Béziers); a period with no data breaks the line.
  const path = (key: Series) => {
    const segments: [number, number][][] = [[]];
    trend.forEach((p, i) => {
      const v = p[key];
      if (v === null) segments.push([]);
      else segments[segments.length - 1].push([x(i), y(v)]);
    });
    return segments
      .filter((pts) => pts.length > 0)
      .map((pts) =>
        pts
          .map((p, i) => {
            if (i === 0) return `M${p[0]} ${p[1]}`;
            const [p0, p1, p2, p3] = [pts[i - 2] ?? pts[i - 1], pts[i - 1], p, pts[i + 1] ?? p];
            return `C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
          })
          .join(" "),
      )
      .join(" ");
  };

  const last = trend[trend.length - 1];
  const summary = last
    ? `Compliance over the last ${trend.length} ${mode}s. Latest ${mode}: ${labels.thisYear} ${last.thisYear ?? "no data"}%, ${labels.lastYear} ${last.lastYear ?? "no data"}%.`
    : "No trend data";

  return (
    <section className="flex min-h-[240px] flex-col rounded-xl border border-line bg-canvas px-[19px] py-[15px]">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <SectionTitle icon={TrendingUp} className="font-semibold">
          Compliance trend
        </SectionTitle>
        <div className="flex min-w-0 items-center gap-[26px] text-[13px] leading-[normal] text-body">
          {(["thisYear", "lastYear"] as const).map((key) => (
            <span key={key} className="flex min-w-0 items-center gap-1.5">
              <span className={cn("size-2 shrink-0 rounded-full", DOTS[key])} />
              <span className="truncate">{labels[key]}</span>
            </span>
          ))}
        </div>
      </div>

      <div ref={ref} role="img" aria-label={summary} className="relative mb-8 ml-10 mr-0.5 mt-5 min-h-[160px] flex-1 lg:min-h-[112px]">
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
              key={p.from}
              aria-hidden
              className={cn(
                "absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand ring-2 ring-canvas",
                i === trend.length - 1 ? "size-2.5" : "size-1.5",
              )}
              style={{ left: `${x(i)}%`, top: `${y(p.thisYear)}%` }}
            />
          ),
        )}

        {/* Hover (or tap) column per point: a tooltip with both values. Edge points anchor to their side so it stays inside the card. */}
        {trend.map((p, i) => (
          <div
            key={p.from}
            aria-hidden
            className="group absolute inset-y-0 w-10 -translate-x-1/2 max-sm:w-6"
            style={{ left: `${x(i)}%` }}
            onPointerUp={pin(i)}
          >
            <div
              className={cn(
                "pointer-events-none absolute top-0 z-10 min-w-[120px] rounded-lg border border-line bg-canvas px-2.5 py-2 text-[13px] leading-[normal] shadow-sm",
                active === i ? "block" : "hidden group-hover:block",
                i === 0 ? "left-0" : i === trend.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2",
              )}
            >
              <div className="mb-1 font-medium text-ink">{p.label}</div>
              {(["thisYear", "lastYear"] as const).map((key) => (
                <div key={key} className="flex items-center gap-1.5 whitespace-nowrap text-body">
                  <span className={cn("size-2 shrink-0 rounded-full", DOTS[key])} />
                  <span>{labels[key]}</span>
                  <span className="ml-auto pl-3 font-medium text-ink">{p[key] === null ? "No data" : `${p[key]}%`}</span>
                </div>
              ))}
            </div>
          </div>
        ))}

        {trend.map((p, i) => (
          <span
            key={p.from}
            aria-hidden
            className={cn(
              "absolute top-full mt-2.5 w-10 -translate-x-1/2 text-center text-[13px] leading-[normal]",
              i === trend.length - 1 ? "font-medium text-ink" : "text-body",
              // Narrow screens thin the labels counting back from the latest, which always stays: every other, then every fourth.
              (trend.length - 1 - i) % 2 === 1 && "max-sm:hidden",
              (trend.length - 1 - i) % 4 === 2 && "max-[340px]:hidden",
            )}
            style={{ left: `${x(i)}%` }}
          >
            {p.label}
          </span>
        ))}
      </div>
    </section>
  );
}
