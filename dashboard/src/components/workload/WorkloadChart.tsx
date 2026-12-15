import type { ReactNode } from "react";
import * as Tooltip from "@radix-ui/react-tooltip";
import { SectionTitle } from "@/components/overview/SectionTitle";
import { cn } from "@/lib/utils";

export interface Bar {
  label: string;
  value: number;
  /** Tailwind background class. */
  colour: string;
  /** Draw the value above the bar in the red "over" colour. */
  alert?: boolean;
  /** Shown above the value when the bar's column is hovered, e.g. "November 2026". */
  tooltip?: string;
}

/** Hovering anywhere in a bar's column (even an empty one) shows its period and value. */
function BarTip({ tip, value, children }: { tip?: string; value: number; children: ReactNode }) {
  if (!tip) return children;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="top"
          sideOffset={6}
          className="z-50 rounded-lg border border-line bg-popover px-3 py-2 text-[13px] leading-[normal] shadow-[0_12px_32px_rgba(0,0,0,0.1)]"
        >
          <p className="font-medium text-ink">{tip}</p>
          <p className="text-body">
            {value} staff overloaded
          </p>
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

interface WorkloadChartProps {
  title: string;
  icon: (props: { className?: string }) => ReactNode;
  legend: { label: string; colour: string }[];
  bars: Bar[];
  /** Many narrow bars: label every third week and the latest, and only the latest value. */
  sparse?: boolean;
  className?: string;
}

/** Vertical bar chart from the Workload Figma: legend, three gridlines (0, half, top), value on each bar. */
export function WorkloadChart({ title, icon, legend, bars, sparse, className }: WorkloadChartProps) {
  const top = Math.max(10, Math.ceil(Math.max(0, ...bars.map((b) => b.value)) / 10) * 10);
  const ticks = [top, top / 2, 0];
  const last = bars.length - 1;
  const shown = (i: number) => !sparse || i === last || (last - i) % 3 === 0;

  return (
    <section className={cn("flex min-h-[240px] min-w-0 flex-col rounded-xl border border-line bg-canvas px-[18px] py-[14px]", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5">
        <SectionTitle icon={icon} className="font-semibold">
          {title}
        </SectionTitle>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[13px] leading-[normal] text-body">
          {legend.map((l) => (
            <span key={l.label} className="flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full", l.colour)} />
              {l.label}
            </span>
          ))}
        </div>
      </div>

      <div
        role="img"
        aria-label={`${title}: ${bars.map((b) => `${b.label} ${b.value}`).join(", ")}`}
        className="relative mb-7 ml-10 mt-6 min-h-[112px] flex-1"
      >
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 border-t border-line" style={{ top: `${((top - t) / top) * 100}%` }}>
            <span className="absolute right-full top-0 -translate-y-1/2 pr-3 text-[13px] leading-[normal] text-body">{t}</span>
          </div>
        ))}

        <div aria-hidden className={cn("absolute inset-0 flex items-end", sparse ? "gap-[10px] px-1.5" : "justify-around px-2")}>
          {bars.map((b, i) => (
            <BarTip key={b.label} tip={b.tooltip} value={b.value}>
            <div className={cn("relative flex h-full flex-col justify-end", sparse ? "flex-1" : "w-[14%] max-w-14")}>
              <div className={cn("relative rounded-t-[3px]", b.colour)} style={{ height: `${(b.value / top) * 100}%` }}>
                {(!sparse || i === last) && (
                  <span
                    className={cn(
                      "absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-[13px] font-medium leading-[normal]",
                      b.alert ? "text-low" : "text-ink",
                    )}
                  >
                    {b.value}
                  </span>
                )}
              </div>
              {shown(i) && (
                <span
                  className={cn(
                    "absolute left-1/2 top-full mt-2.5 -translate-x-1/2 whitespace-nowrap text-[13px] leading-[normal]",
                    sparse && i === last ? "font-medium text-ink" : "text-body",
                    !sparse && "max-sm:text-[11px]",
                  )}
                >
                  {b.label}
                </span>
              )}
            </div>
            </BarTip>
          ))}
        </div>
      </div>
    </section>
  );
}
