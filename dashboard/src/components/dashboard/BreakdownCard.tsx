"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BarChart } from "@/components/icons/figma";
import { Legend } from "@/components/overview/DepartmentChart";
import { SectionTitle } from "@/components/overview/SectionTitle";
import { COMPLIANT_PERCENT, type DepartmentSummary } from "@/lib/overview";
import { cn } from "@/lib/utils";

type Kind = "division" | "department";

const TABS: { kind: Kind; label: string }[] = [
  { kind: "division", label: "Division" },
  { kind: "department", label: "Department" },
];

// Geometry from the Figma "Division chart": each column's top 92px holds the name and staff count;
// the rest is 100%, marked by a dashed target line. It stretches with the card, so bars are
// percentages of whatever height the page gives them.
const HEAD = 92;

// Lime bars: pale for most columns, stronger for the best-performing one.
const BAR = "bg-[color-mix(in_srgb,var(--color-title-icon)_22%,transparent)]";
const BAR_LOW = "bg-[color-mix(in_srgb,var(--color-bar-low)_45%,transparent)]"; // a soft blush of the legend's "Below 70%" red
const BAR_BEST = "bg-[color-mix(in_srgb,var(--color-title-icon)_55%,transparent)]";

interface BreakdownCardProps {
  divisions: DepartmentSummary[];
  departments: DepartmentSummary[];
}

export function BreakdownCard({ divisions, departments }: BreakdownCardProps) {
  const [kind, setKind] = useState<Kind>("division");
  const units = kind === "division" ? divisions : departments;
  const best = Math.max(...units.map((u) => u.compliance));
  // The unit page opens on the same period as the dashboard.
  const period = useSearchParams().toString();
  const base = kind === "division" ? "/overview/divisions" : "/overview/departments";

  return (
    <section className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <SectionTitle icon={BarChart}>Breakdown</SectionTitle>
          <Legend />
        </div>
        <div role="tablist" aria-label="Group by" className="flex gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.kind}
              type="button"
              role="tab"
              aria-selected={kind === tab.kind}
              onClick={() => setKind(tab.kind)}
              className={cn(
                "h-11 rounded-full px-4 text-[13px] md:h-[30px] md:px-3.5 font-medium leading-[normal] outline-none focus-visible:ring-2 focus-visible:ring-ring",
                kind === tab.kind ? "bg-field text-ink" : "text-body hover:bg-field/60",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {units.length === 0 ? (
        <p className="py-16 text-center text-[14px] text-ink-muted">No {kind} data for this week.</p>
      ) : (
        <div className="mt-10 min-h-[300px] flex-1 overflow-x-auto slim-scroll max-md:pb-2">
          <ul className="flex h-full min-w-full">
            {units.map((u) => {
              const pct = Math.min(u.compliance, 100);
              return (
                <li key={u.id} className="flex min-w-[92px] flex-1 border-l border-line">
                  <Link
                    href={`${base}/${encodeURIComponent(u.id)}${period ? `?${period}` : ""}`}
                    aria-label={`${u.name}: ${u.compliance}% compliance, ${u.staffCount} staff`}
                    className="group flex flex-1 flex-col outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="relative shrink-0" style={{ height: HEAD }}>
                      <p className="absolute left-[5px] right-[5px] top-2 line-clamp-3 text-[12px] leading-4 text-ink-muted group-hover:underline" title={u.name}>
                        {u.name}
                      </p>
                      <span className="absolute left-[5px] top-[62px] whitespace-nowrap text-[12px] leading-[normal] text-[#94948f]">
                        {u.staffCount} staff
                      </span>
                    </div>
                    <div className="relative flex-1 border-t border-dashed border-line-input">
                      <div
                        className={cn("absolute bottom-0 left-0 w-[calc(100%-4px)]", u.compliance < COMPLIANT_PERCENT ? BAR_LOW : u.compliance === best ? BAR_BEST : BAR)}
                        style={{ height: `${pct}%` }}
                      />
                      <p
                        className="absolute left-[5px] whitespace-nowrap text-[15px] font-medium leading-[normal] tracking-[-0.2px] text-ink"
                        style={{ bottom: `max(0px, calc(${pct}% - 26px))` }}
                      >
                        {u.compliance}%
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
