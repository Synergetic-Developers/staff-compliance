"use client";

import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { HoverPopover } from "@/components/ui/hover-popover";
import { Breadcrumb, type Crumb } from "@/components/shared/Breadcrumb";
import { PAGE_TITLE } from "@/components/shared/page-title";
import { PeriodPicker } from "@/components/shared/PeriodPicker";
import { usePeriodParams } from "@/hooks/use-period-params";
import type { Period, PeriodBounds } from "@/lib/period";

interface PeriodHeaderProps {
  title: string;
  icon?: ReactNode;
  crumbs?: Crumb[];
  crumbTone?: "brand" | "plain";
  /** Explains the page: an info icon after the title, opened on hover or click. */
  info?: { label: string; content: ReactNode };
  period: Period;
  bounds: PeriodBounds;
}

/** Breadcrumb, title and period picker, laid out like the Risk register's page header. */
export function PeriodHeader({ title, icon, crumbs, crumbTone, info, period, bounds }: PeriodHeaderProps) {
  const { setPeriod } = usePeriodParams();
  return (
    <header className="flex flex-col gap-2">
      {crumbs && <Breadcrumb items={crumbs} tone={crumbTone} />}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className={`flex min-w-0 items-center gap-3 ${PAGE_TITLE}`}>
          {icon && <span className="flex size-8 shrink-0 items-center justify-center text-brand">{icon}</span>}
          {title}
          {info && (
            <HoverPopover standalone label={info.label} panel={info.content} className="flex text-ink-muted hover:text-ink">
              <Info className="size-[18px]" aria-label={info.label} />
            </HoverPopover>
          )}
        </h1>
        <PeriodPicker value={period} bounds={bounds} onChange={setPeriod} />
      </div>
    </header>
  );
}
