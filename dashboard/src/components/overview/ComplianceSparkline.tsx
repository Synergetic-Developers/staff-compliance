import { useId } from "react";
import { TrendingUp } from "@/components/icons/figma";
import { SectionTitle } from "@/components/overview/SectionTitle";
import { useActivePoint } from "@/components/overview/use-active-point";
import type { TrendPoint } from "@/lib/dashboard";
import type { PeriodMode } from "@/lib/period";
import { cn } from "@/lib/utils";

interface ComplianceSparklineProps {
  trend: TrendPoint[];
  /** What one point is: the trend steps by the selected period's mode. */
  mode: PeriodMode;
  className?: string;
  /** Height of the plot area. */
  plotClassName?: string;
}

const PAD = 12; // % of the plot kept clear above and below so the line and end dot never touch the edge
const MIN_SPAN = 10; // pts; a flat series would otherwise stretch noise to full height

/** A minified compliance trend: one smooth line, a soft area under it, the latest point marked. */
export function ComplianceSparkline({ trend, mode, className, plotClassName = "h-14" }: ComplianceSparklineProps) {
  const id = useId();
  const { active, ref, pin } = useActivePoint();
  const values = trend.flatMap((p) => (p.thisYear === null ? [] : [p.thisYear]));
  if (values.length === 0) return null;

  // Scale to the data (centred when it is nearly flat); the 100% target is deliberately not drawn.
  const [min, max] = [Math.min(...values), Math.max(...values)];
  const span = Math.max(max - min, MIN_SPAN);
  const top = max + (span - (max - min)) / 2;
  const x = (i: number) => (trend.length > 1 ? (i / (trend.length - 1)) * 100 : 50);
  const y = (v: number) => PAD + ((top - v) / span) * (100 - 2 * PAD);

  // Catmull-Rom as cubic Béziers, like the dashboard trend; a period with no data breaks the line.
  const segments: [number, number][][] = [[]];
  trend.forEach((p, i) => {
    if (p.thisYear === null) segments.push([]);
    else segments[segments.length - 1].push([x(i), y(p.thisYear)]);
  });
  const curve = (pts: [number, number][]) =>
    pts
      .map((p, i) => {
        if (i === 0) return `M${p[0]} ${p[1]}`;
        const [p0, p1, p2, p3] = [pts[i - 2] ?? pts[i - 1], pts[i - 1], p, pts[i + 1] ?? p];
        return `C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
      })
      .join(" ");
  const drawable = segments.filter((pts) => pts.length > 1);
  const line = drawable.map(curve).join(" ");
  const area = drawable
    .map((pts) => `${curve(pts)} L${pts[pts.length - 1][0]} 100 L${pts[0][0]} 100 Z`)
    .join(" ");

  const lastIndex = trend.reduce((last, p, i) => (p.thisYear === null ? last : i), 0);
  const latest = trend[lastIndex].thisYear as number;
  const summary = `Compliance over the last ${trend.length} ${mode}s, from ${values[0]}% to ${latest}%. Latest ${mode}: ${latest}%.`;

  return (
    <section className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between gap-2.5">
        <SectionTitle icon={TrendingUp}>Compliance trend</SectionTitle>
        <span className="text-[12px] leading-[normal] text-ink-muted">
          Last {trend.length} {mode}s
        </span>
      </div>

      <div ref={ref} role="img" aria-label={summary} className={cn("relative", plotClassName)}>
        <div className="absolute inset-0">
          <svg className="absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--color-brand)" stopOpacity="0.18" />
                <stop offset="1" stopColor="var(--color-brand)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <g className="spark-reveal">
              <path d={area} fill={`url(#${id})`} />
              <path d={line} fill="none" stroke="var(--color-brand)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </g>
          </svg>

          <span
            aria-hidden
            className="spark-dot absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand ring-[3px] ring-canvas"
            style={{ left: `${x(lastIndex)}%`, top: `${y(latest)}%` }}
          />

          {/* Hover (or tap) column per point: a guide dot and a tooltip with the figure. Edge points anchor to their side. */}
          {trend.map((p, i) =>
            p.thisYear === null ? null : (
              <div key={p.from} aria-hidden className="group absolute inset-y-0 w-4 -translate-x-1/2 max-sm:w-6" style={{ left: `${x(i)}%` }} onPointerUp={pin(i)}>
                <span
                  className={cn(
                    "absolute left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 scale-50 rounded-full bg-brand opacity-0 ring-2 ring-canvas transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-100 group-hover:opacity-100",
                    active === i && "scale-100 opacity-100",
                  )}
                  style={{ top: `${y(p.thisYear)}%` }}
                />
                <div
                  className={cn(
                    "pointer-events-none absolute bottom-full z-10 mb-1 whitespace-nowrap rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-[13px] leading-[normal] shadow-[0_8px_24px_rgba(0,0,0,0.08)]",
                    active === i ? "block" : "hidden group-hover:block",
                    i === 0 ? "left-0" : i === trend.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2",
                  )}
                >
                  <span className="text-body">{p.label}</span>
                  <span className="ml-2.5 font-medium text-ink">{p.thisYear}%</span>
                </div>
              </div>
            ),
          )}
        </div>
      </div>
    </section>
  );
}
