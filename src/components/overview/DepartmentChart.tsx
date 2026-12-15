"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import * as Tooltip from "@radix-ui/react-tooltip";
import { SectionTitle } from "@/components/overview/SectionTitle";
import { BarChart } from "@/components/icons/figma";
import { complianceBand, COMPLIANT_PERCENT, type DepartmentSummary } from "@/lib/overview";

export const BAR_COLOUR = {
  high: "bg-bar-high",
  ok: "bg-bar-ok",
  low: "bg-bar-low",
} as const;

const LEGEND = [
  { band: "high", range: "100% and above", name: "Dark green" },
  { band: "ok", range: `${COMPLIANT_PERCENT}% to 99%`, name: "Muted green" },
  { band: "low", range: `Below ${COMPLIANT_PERCENT}%`, name: "Muted red" },
] as const;

// Geometry from the Figma "Department chart" (360px wide): 48px row pitch, bars start 136px in and
// run 223px for 100%, with a dashed target line on the right edge.
const ROW = 48;
const LABEL_WIDTH = 124;
const BAR_LEFT = 136;
const TRACK_RESERVE = BAR_LEFT + 1; // bar area ends 1px before the right edge (the target line)

export function Legend() {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        aria-label="How bars are coloured"
        className="flex h-4 w-4 items-center justify-center rounded-[8px] border-[1.25px] border-body text-[11px] font-medium leading-none text-body outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        ?
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="bottom"
          align="start"
          sideOffset={8}
          className="z-50 flex w-[248px] flex-col gap-2.5 rounded-xl border border-line bg-popover px-3.5 pb-3.5 pt-3 shadow-[0_12px_32px_rgba(0,0,0,0.1)]"
        >
          <p className="text-[13px] font-medium leading-[normal] text-ink">How bars are coloured</p>
          {LEGEND.map(({ band, range, name }) => (
            <div key={band} className="flex items-center gap-2.5 text-[13px] leading-[normal]">
              <span className={`size-3 shrink-0 rounded-[3px] border border-line ${BAR_COLOUR[band]}`} />
              <span className="min-w-0 flex-1 font-medium text-ink">{range}</span>
              <span className="whitespace-nowrap text-body">{name}</span>
            </div>
          ))}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

interface DepartmentChartProps {
  departments: DepartmentSummary[];
}

export function DepartmentChart({ departments }: DepartmentChartProps) {
  const query = useSearchParams().toString(); // keeps the selected period on the department page
  const height = departments.length * ROW - 11;
  return (
    <section>
      <div className="flex items-center gap-2.5">
        <SectionTitle icon={BarChart}>Department breakdown</SectionTitle>
        <Legend />
      </div>

      {/* Chart top sits 31px under the heading; the "100%" caption is 20px above it. */}
      <div className="relative mt-[31px] w-full" style={{ height }}>
        <p className="absolute -top-5 right-0 whitespace-nowrap text-[11px] font-medium leading-[normal] text-ink-muted">100%</p>

        <ul>
          {departments.map((d, i) => (
            <li key={d.id} className="group absolute inset-x-0 h-12" style={{ top: i * ROW }}>
              <p
                className="absolute left-0 top-[-6.5px] h-[17px] overflow-hidden text-ellipsis whitespace-nowrap text-[12px] leading-[normal] text-[#666661] group-hover:underline"
                style={{ width: LABEL_WIDTH }}
              >
                {d.name}
              </p>
              <span className="absolute left-0 top-[11.5px] whitespace-nowrap py-0.5 text-[12px] leading-[normal] text-[#94948f]">
                {d.staffCount} staff
              </span>
              <div
                role="img"
                aria-label={`${d.name}: ${d.compliance}% compliance`}
                className={`absolute top-1 flex h-8 items-center justify-end pr-4 ${BAR_COLOUR[complianceBand(d.compliance)]}`}
                style={{
                  left: BAR_LEFT,
                  width: `calc((100% - ${TRACK_RESERVE}px) * ${Math.min(d.compliance, 100) / 100})`,
                }}
              >
                <span className={`whitespace-nowrap text-[15px] font-medium leading-[normal] tracking-[-0.2px] ${complianceBand(d.compliance) === "low" ? "text-[#b24f4a]" : "text-ink"}`}>
                  {d.compliance}%
                </span>
              </div>
              <div className="absolute inset-x-0 top-9 h-px bg-line" />
              {/* Covers the whole row so the label and bar both open the department. */}
              <Link
                href={`/overview/departments/${encodeURIComponent(d.id)}${query ? `?${query}` : ""}`}
                aria-label={`${d.name} department`}
                title={d.name}
                className="absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </li>
          ))}
        </ul>

        {/* Dashed 100% target line: 3px dashes every 6px, as in the Figma asset. */}
        <div
          aria-hidden
          className="absolute right-0 top-0 w-px"
          style={{
            height: departments.length * ROW - 12,
            backgroundImage:
              "linear-gradient(to bottom, var(--color-line-input) 0 1.5px, transparent 1.5px 4.5px, var(--color-line-input) 4.5px 6px)",
            backgroundSize: "1px 6px",
          }}
        />
      </div>
    </section>
  );
}
