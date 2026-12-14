"use client";

import { useState } from "react";
import { BarChart } from "@/components/icons/figma";
import { BAR_COLOUR, Legend } from "@/components/overview/DepartmentChart";
import { SectionTitle } from "@/components/overview/SectionTitle";
import { complianceBand, type DepartmentSummary } from "@/lib/overview";
import { cn } from "@/lib/utils";

type Kind = "division" | "department";

const TABS: { kind: Kind; label: string }[] = [
  { kind: "division", label: "Division" },
  { kind: "department", label: "Department" },
];

// Geometry from the Figma "Division chart": a 330px column whose top 104px holds the name and
// staff badge, and whose remaining 226px is 100%, marked by a dashed target line.
const CHART_HEIGHT = 330;
const TARGET_TOP = 104;
const PX_PER_PERCENT = (CHART_HEIGHT - TARGET_TOP) / 100;

interface BreakdownCardProps {
  divisions: DepartmentSummary[];
  departments: DepartmentSummary[];
}

export function BreakdownCard({ divisions, departments }: BreakdownCardProps) {
  const [kind, setKind] = useState<Kind>("division");
  const units = kind === "division" ? divisions : departments;

  return (
    <section>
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
                "h-[30px] rounded-full px-3.5 text-[13px] font-medium leading-[normal] outline-none focus-visible:ring-2 focus-visible:ring-ring",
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
        <div className="mt-10 overflow-x-auto">
          <ul className="flex min-w-full" style={{ height: CHART_HEIGHT }}>
            {units.map((u) => {
              const height = Math.min(u.compliance, 100) * PX_PER_PERCENT;
              return (
                <li
                  key={u.id}
                  role="img"
                  aria-label={`${u.name}: ${u.compliance}% compliance, ${u.staffCount} staff`}
                  className="relative min-w-[92px] flex-1 border-l border-line"
                >
                  <p className="absolute left-[5px] right-[5px] top-2 line-clamp-3 text-[13px] font-medium leading-4 text-ink" title={u.name}>
                    {u.name}
                  </p>
                  <span className="absolute left-[5px] top-[62px] whitespace-nowrap rounded-full bg-field px-2 py-[3px] text-[12px] leading-[normal] text-ink">
                    {u.staffCount} staff
                  </span>
                  <div
                    className={cn("absolute bottom-0 left-0 w-[calc(100%-4px)]", BAR_COLOUR[complianceBand(u.compliance)])}
                    style={{ height }}
                  />
                  <div
                    aria-hidden
                    className="absolute -left-px top-[104px] w-[calc(100%+1px)] border-t border-dashed border-line-input"
                  />
                  <p
                    className="absolute left-[5px] whitespace-nowrap text-[32px] font-light leading-[normal] tracking-[-1px] text-ink"
                    style={{ top: Math.min(CHART_HEIGHT + 4 - height, CHART_HEIGHT - 44) }}
                  >
                    {u.compliance}%
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
