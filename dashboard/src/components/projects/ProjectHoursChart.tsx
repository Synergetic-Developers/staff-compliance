"use client";

import { useState, type ReactNode } from "react";
import type { HoursBucket } from "@/lib/project-detail";
import { cn } from "@/lib/utils";

// Non-billable green and every size below are read off the Figma "Hours by day" / "Hours logged by week" cards.
const NON_BILLABLE = "bg-[#8fc3a1]";
const LEGEND = [
  { label: "Billable", dot: "bg-brand" },
  { label: "Non-billable", dot: NON_BILLABLE },
];

// Plot insets from the card's padding box (the axis labels sit in the left gap) and the bar width.
const SIZES = {
  narrow: { plot: "ml-8 -mr-1", bar: "w-[26px]" }, // 420px card, 7 bars
  wide: { plot: "ml-10", bar: "w-7" }, // 756px card, 12 bars
} as const;

const num = (n: number) => n.toLocaleString("en-US");

/** Smallest 1, 2, 5 or 10 × 10ⁿ at or above `value`, so the axis reads 0 / half / max. */
function niceMax(value: number) {
  if (value <= 0) return 10;
  const power = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 5, 10].map((m) => m * power).find((m) => m >= value)!;
}

interface ProjectHoursChartProps {
  title: string;
  icon: (props: { className?: string }) => ReactNode;
  buckets: HoursBucket[];
  /** Which bar is drawn bold: the busiest one, or the newest. */
  emphasis: "peak" | "last";
  size: keyof typeof SIZES;
}

/** Stacked billable / non-billable bars on a three-line axis, as in the Figma project charts. */
export function ProjectHoursChart({ title, icon: Icon, buckets, emphasis, size }: ProjectHoursChartProps) {
  const totals = buckets.map((b) => b.billable + b.nonBillable);
  const max = niceMax(Math.max(0, ...totals));
  const peak = totals.indexOf(Math.max(...totals));
  const bold = emphasis === "last" ? buckets.length - 1 : totals[peak] > 0 ? peak : -1;
  const [tapped, setTapped] = useState<number | null>(null); // a tapped column shows its value and label
  const few = buckets.length <= 7; // few bars: label every one, otherwise only the bold one

  const summary = `${title}. ${buckets
    .map((b, i) => `${b.label} ${num(totals[i])} hours`)
    .join(", ")}.`;

  return (
    <section className="min-h-[240px] overflow-hidden rounded-xl border border-line bg-canvas px-[19px] py-[15px]">
      <h2 className="flex items-center gap-2.5 text-sm font-semibold leading-[normal] text-ink">
        <span className="flex size-6 items-center justify-center rounded-md bg-chip">
          <Icon />
        </span>
        {title}
      </h2>

      <div className="mt-2 flex items-center gap-[17px] text-[13px] leading-[normal] text-body">
        {LEGEND.map(({ label, dot }) => (
          <span key={label} className="flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", dot)} />
            {label}
          </span>
        ))}
      </div>

      <div role="img" aria-label={summary} className={cn("relative mb-3 mt-5 h-[112px]", SIZES[size].plot)}>
        {[max, max / 2, 0].map((tick) => (
          <div key={tick} className="absolute inset-x-0 border-t border-line" style={{ top: `${100 - (tick / max) * 100}%` }}>
            <span className="absolute right-full top-0 -translate-y-1/2 pr-2.5 text-[13px] leading-[normal] text-body">
              {num(tick)}
            </span>
          </div>
        ))}

        <div className="absolute inset-0 flex" aria-hidden>
          {buckets.map((b, i) => {
            const total = totals[i];
            const isBold = i === bold;
            return (
              <div
                key={`${b.label}-${i}`}
                onClick={() => setTapped(tapped === i ? null : i)}
                className="relative h-full min-w-0 flex-1"
              >
                {total > 0 && (
                  <>
                    <div
                      className={cn("absolute bottom-0 left-1/2 flex max-w-[70%] -translate-x-1/2 flex-col", SIZES[size].bar)}
                      style={{ height: `${(total / max) * 100}%`, minHeight: 2 }}
                    >
                      <div className={cn("rounded-t-[3px]", NON_BILLABLE)} style={{ flex: b.nonBillable }} />
                      <div className="bg-brand" style={{ flex: b.billable }} />
                    </div>
                    {(few || isBold || tapped === i) && (
                      <span
                        className={cn(
                          "absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-xs leading-[normal]",
                          isBold ? "font-medium text-ink" : "text-body",
                        )}
                        style={{ bottom: `calc(${(total / max) * 100}% + 4px)` }}
                      >
                        {num(total)}
                      </span>
                    )}
                  </>
                )}
                {(buckets.length <= 12 || i % 5 === 0 || tapped === i) && (
                  <span
                    className={cn(
                      "absolute left-1/2 top-full mt-2.5 -translate-x-1/2 whitespace-nowrap text-[13px] leading-[normal]",
                      // Phones: twelve week labels overlap, so keep every third and the bold one.
                      buckets.length > 7 && i % 3 !== 0 && !isBold && tapped !== i && "max-sm:hidden",
                      isBold ? "font-medium text-ink" : "text-body",
                    )}
                  >
                    {b.label}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
