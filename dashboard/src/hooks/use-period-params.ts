"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PERIOD_MODES, type Period, type PeriodParams } from "@/lib/period";

/** The selected period as it lives in the page URL (`?mode=day&date=2026-04-02`), and how to change it. */
export function usePeriodParams() {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();

  const params: PeriodParams = {
    mode: PERIOD_MODES.find((mode) => mode === search.get("mode")),
    date: search.get("date") ?? undefined,
  };
  const setPeriod = (period: Period) =>
    router.replace(`${pathname}?mode=${period.mode}&date=${period.from}`);

  return { params, setPeriod };
}
