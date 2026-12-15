"use client";

import { useEffect, useRef, useState } from "react";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from "@/components/icons/figma";
import { addMonths, monthGrid } from "@/lib/month-grid";
import {
  formatPeriod,
  isSelectable,
  latestPeriod,
  PERIOD_MODES,
  resolvePeriod,
  type Period,
  type PeriodBounds,
  type PeriodMode,
} from "@/lib/period";
import { cn } from "@/lib/utils";

interface PeriodPickerProps {
  value: Period;
  bounds: PeriodBounds;
  onChange: (period: Period) => void;
}

const DAY_NAMES = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const MODE_LABEL: Record<PeriodMode, string> = { day: "Day", week: "Week", month: "Month" };
const MONTH_NAMES = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2000, i, 1))),
);

const CELL =
  "text-[15px] font-medium leading-[normal] tracking-[-0.3px] outline-none focus-visible:ring-2 focus-visible:ring-ring";
/** The chosen cell: the logo's lime (muted in dark mode), no border. */
const ACTIVE = "border-transparent bg-[var(--color-pick)] text-[var(--color-pick-ink)]";

/** The Figma "Period filter": a pill that opens a calendar where a day, a whole week or a whole month is picked, then applied. */
export function PeriodPicker({ value, bounds, onChange }: PeriodPickerProps) {
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(value);
  const [view, setView] = useState(value.from.slice(0, 7)); // the month on show, "YYYY-MM"
  const today = new Date().toISOString().slice(0, 10);
  const { mode } = pending;
  const pick = (period: Period) => isSelectable(period, bounds) && setPending(period);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = () => {
    if (!open) {
      setPending(value);
      setView(value.from.slice(0, 7));
    }
    setOpen((o) => !o);
  };

  // Keep the same date when it exists in the new mode, otherwise fall back to the newest period.
  const switchMode = (next: PeriodMode) => {
    const same = resolvePeriod(next, pending.from);
    const period = isSelectable(same, bounds) ? same : latestPeriod(next, bounds);
    setPending(period);
    setView(period.from.slice(0, 7));
  };

  const apply = () => {
    if (pending.mode !== value.mode || pending.from !== value.from) onChange(pending);
    setOpen(false);
  };

  const step = mode === "month" ? 12 : 1;
  const heading = mode === "month" ? view.slice(0, 4) : formatPeriod(resolvePeriod("month", `${view}-01`));

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="flex items-center gap-2.5 rounded-full bg-field px-3.5 py-[9px] text-[13px] font-medium leading-[normal] text-ink outline-none transition-colors hover:bg-chip focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Calendar />
        {formatPeriod(value)}
        <ChevronDown />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={`Select a ${mode}`}
          className="absolute right-0 top-[calc(100%+8px)] z-30 flex w-[360px] max-w-[calc(100vw-2rem)] flex-col gap-3.5 rounded-2xl border border-line bg-surface p-4 shadow-[0_24px_24px_rgba(0,0,0,0.12),0_2px_3px_rgba(0,0,0,0.04)] duration-200 animate-in fade-in-0 zoom-in-95"
        >
          <div className="flex gap-0.5">
            {PERIOD_MODES.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={m === mode}
                onClick={() => switchMode(m)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-[13px] font-medium leading-[normal] outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  m === mode ? "bg-field text-ink" : "text-body hover:bg-field/60",
                )}
              >
                {MODE_LABEL[m]}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <p className="text-[22px] font-semibold leading-[normal] tracking-[-0.6px] text-ink">{heading}</p>
            <div className="flex items-center rounded-full border border-line">
              <button
                type="button"
                aria-label={mode === "month" ? "Previous year" : "Previous month"}
                onClick={() => setView(addMonths(view, -step))}
                className="flex size-[26px] items-center justify-center rounded-full text-ink hover:bg-field"
              >
                <ChevronLeft />
              </button>
              <button
                type="button"
                aria-label="Back to the selection"
                onClick={() => setView(pending.from.slice(0, 7))}
                className="flex size-[26px] items-center justify-center rounded-full hover:bg-field"
              >
                <span className="size-1 rounded-full bg-ink" />
              </button>
              <button
                type="button"
                aria-label={mode === "month" ? "Next year" : "Next month"}
                onClick={() => setView(addMonths(view, step))}
                className="flex size-[26px] items-center justify-center rounded-full text-ink hover:bg-field"
              >
                <ChevronRight />
              </button>
            </div>
          </div>

          {mode === "month" ? (
            <div className="grid grid-cols-3 gap-2">
              {MONTH_NAMES.map((name, i) => {
                const period = resolvePeriod("month", `${view.slice(0, 4)}-${String(i + 1).padStart(2, "0")}-01`);
                const ok = isSelectable(period, bounds);
                const selected = pending.mode === "month" && pending.from === period.from;
                return (
                  <button
                    key={name}
                    type="button"
                    disabled={!ok}
                    aria-pressed={selected}
                    aria-label={formatPeriod(period)}
                    onClick={() => pick(period)}
                    className={cn(
                      CELL,
                      "rounded-[10px] border py-3",
                      selected ? ACTIVE : "border-line text-ink",
                      ok ? !selected && "hover:bg-field" : "cursor-not-allowed opacity-50",
                    )}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          ) : (
            <div>
              <div className="grid grid-cols-7 gap-1.5 pb-2">
                {DAY_NAMES.map((name) => (
                  <span key={name} className="text-[11px] font-medium leading-[normal] tracking-[1.1px] text-body">
                    {name}
                  </span>
                ))}
              </div>
              <div className={cn("flex flex-col", mode === "week" ? "gap-2" : "gap-1")}>
                {monthGrid(view).map((row, i, rows) => {
                  if (mode === "day") {
                    return (
                      <div key={row.monday} className="grid grid-cols-7 gap-1.5">
                        {row.days.map((day) => {
                          const period = resolvePeriod("day", day);
                          const ok = isSelectable(period, bounds);
                          const selected = pending.mode === "day" && pending.from === day;
                          return (
                            <button
                              key={day}
                              type="button"
                              disabled={!ok}
                              aria-pressed={selected}
                              aria-label={formatPeriod(period)}
                              onClick={() => pick(period)}
                              className={cn(
                                CELL,
                                "rounded-[10px] border-t px-1.5 pb-2 pt-[7px] text-center",
                                selected ? ACTIVE : "border-line",
                                !selected && (day.slice(0, 7) !== view ? "text-ink-muted" : "text-ink"),
                                !selected && day === today && "text-brand",
                                ok ? !selected && "hover:bg-field" : "cursor-not-allowed opacity-50",
                              )}
                            >
                              {Number(day.slice(8))}
                            </button>
                          );
                        })}
                      </div>
                    );
                  }
                  const period = resolvePeriod("week", row.monday);
                  const ok = isSelectable(period, bounds);
                  const selected = pending.mode === "week" && pending.from === row.monday;
                  // The selected band has no top line, so the row above closes with its own.
                  const above = pending.mode === "week" && pending.from === rows[i + 1]?.monday;
                  return (
                    <button
                      key={row.monday}
                      type="button"
                      disabled={!ok}
                      aria-pressed={selected}
                      aria-label={formatPeriod(period)}
                      onClick={() => pick(period)}
                      className={cn(
                        "-mx-1.5 grid grid-cols-7 gap-1.5 rounded-[10px] px-1.5 py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selected && "bg-[var(--color-pick)]",
                        !selected && (ok ? "hover:bg-field" : "cursor-not-allowed"),
                      )}
                    >
                      {row.days.map((day) => (
                        <span
                          key={day}
                          className={cn(
                            CELL,
                            "border-t pb-2 pt-[7px] text-center",
                            above && "border-b",
                            selected ? ACTIVE : "border-line",
                            !selected && (!ok || day.slice(0, 7) !== view ? "text-ink-muted" : "text-ink"),
                            !ok && "opacity-50",
                            !selected && day === today && "text-brand",
                          )}
                        >
                          {Number(day.slice(8))}
                        </span>
                      ))}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-[3px] text-[13px] font-medium leading-[normal]">
              <span className="text-body">Selected</span>
              <span className="truncate text-ink">{formatPeriod(pending)}</span>
            </div>
            <button
              type="button"
              onClick={apply}
              className="shrink-0 rounded-full bg-brand px-[18px] py-[9px] text-[13px] font-medium leading-[normal] text-white outline-none transition-colors hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-ring"
            >
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
