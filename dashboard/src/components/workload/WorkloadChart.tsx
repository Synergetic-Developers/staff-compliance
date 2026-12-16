"use client";

import { useState, type PointerEvent, type ReactNode } from "react";
import { SectionTitle } from "@/components/overview/SectionTitle";
import { cn } from "@/lib/utils";

export interface Bar {
  label: string;
  value: number;
  /** Tailwind background class. */
  colour: string;
  /** Draw the value above the bar in the red "over" colour. */
  alert?: boolean;
  /** Shown above the bar on hover (mouse) or tap (touch), e.g. "November 2026". */
  tooltip?: string;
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

  // Mouse: hover shows the nearest bar's tip. Touch: tap toggles it, and the whole plot is the target since the bars are narrow.
  const [active, setActive] = useState<number | null>(null);
  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    const i = Math.min(last, Math.max(0, Math.floor(((e.clientX - left) / width) * bars.length)));
    return bars[i]?.tooltip ? i : null;
  };
  const tipBar = active === null ? null : bars[active];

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
        className="relative mb-7 ml-10 mt-6 min-h-[112px] flex-1 max-sm:mb-10"
      >
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 border-t border-line" style={{ top: `${((top - t) / top) * 100}%` }}>
            <span className="absolute right-full top-0 -translate-y-1/2 pr-3 text-[13px] leading-[normal] text-body">{t}</span>
          </div>
        ))}

        <div
          aria-hidden
          onPointerMove={(e) => e.pointerType === "mouse" && setActive(pick(e))}
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
          onPointerUp={(e) => {
            if (e.pointerType === "mouse") return;
            const i = pick(e);
            setActive(i === active ? null : i);
          }}
          className={cn("absolute inset-0 flex items-end", sparse ? "gap-1 px-1.5 sm:gap-[10px]" : "justify-around px-2")}
        >
          {bars.map((b, i) => (
            <div key={b.label} className={cn("relative flex h-full flex-col justify-end", sparse ? "flex-1" : "w-[14%] max-w-14")}>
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
                    !sparse && "max-sm:w-11 max-sm:whitespace-normal max-sm:text-center max-sm:text-[11px]",
                  )}
                >
                  {b.label}
                </span>
              )}
            </div>
          ))}
        </div>

        {tipBar && active !== null && (
          <div
            role="status"
            className={cn(
              "pointer-events-none absolute z-10 whitespace-nowrap rounded-lg border border-line bg-popover px-3 py-2 text-[13px] leading-[normal] shadow-[0_12px_32px_rgba(0,0,0,0.1)]",
              active < last / 4 ? "left-0" : active > (last * 3) / 4 ? "right-0" : "-translate-x-1/2",
            )}
            style={{
              bottom: `calc(${(tipBar.value / top) * 100}% + 28px)`,
              left: active < last / 4 || active > (last * 3) / 4 ? undefined : `${((active + 0.5) / bars.length) * 100}%`,
            }}
          >
            <p className="font-medium text-ink">{tipBar.tooltip}</p>
            <p className="text-body">{tipBar.value} staff overloaded</p>
          </div>
        )}
      </div>
    </section>
  );
}
