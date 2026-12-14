"use client";

import type { ReactNode } from "react";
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
  period: Period;
  bounds: PeriodBounds;
}

/** Breadcrumb, title and period picker, laid out like the Risk register's page header. */
export function PeriodHeader({ title, icon, crumbs, crumbTone, period, bounds }: PeriodHeaderProps) {
  const { setPeriod } = usePeriodParams();
  return (
    <header className="flex flex-col gap-2">
      {crumbs && <Breadcrumb items={crumbs} tone={crumbTone} />}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className={`flex items-center gap-3 ${PAGE_TITLE}`}>
          {icon && <span className="flex size-8 shrink-0 items-center justify-center text-title-icon">{icon}</span>}
          {title}
        </h1>
        <PeriodPicker value={period} bounds={bounds} onChange={setPeriod} />
      </div>
    </header>
  );
}
