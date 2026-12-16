"use client";

import { ChevronLeft, ChevronRight } from "@/components/icons/figma";
import { PillSelect } from "@/components/overview/PillSelect";

const PAGE_SIZES = [8, 16, 32, 64].map((n) => ({ value: String(n), label: String(n) }));

interface PagerProps {
  pageSize: number;
  onPageSizeChange: (size: number) => void;
  /** Zero-based. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** Centred between the two, e.g. "Showing 8 of 13". Drops above them on narrow screens. */
  summary?: string;
}

/** Table footer: "Rows per page 8 ⇅" on the left, an optional summary in the middle, "Page 1 of 2 ‹ ›" on the right (Figma). */
export function Pager({ pageSize, onPageSizeChange, page, pageCount, onPageChange, summary }: PagerProps) {
  return (
    <div className="flex flex-wrap items-center border-t border-line px-4 py-2 md:px-5 md:py-[13px]">
      {/* The two sides share the width equally, so the summary between them is truly centred. */}
      <div className="flex flex-1 items-center justify-start">
        <PillSelect
          label="Rows per page"
          value={String(pageSize)}
          options={PAGE_SIZES}
          align="start"
          onChange={(v) => onPageSizeChange(Number(v))}
        />
      </div>
      {summary && (
        <p className="whitespace-nowrap text-center text-[14px] text-ink-muted max-sm:order-first max-sm:mb-2 max-sm:w-full">{summary}</p>
      )}
      <div className="flex flex-1 items-center justify-end gap-2.5 max-md:basis-full max-md:justify-between">
        <p className="text-[14px] font-medium text-ink">
          Page {page + 1} of {pageCount}
        </p>
        <div className="flex gap-2.5">
          {[
            { label: "Previous page", icon: ChevronLeft, to: page - 1, disabled: page === 0 },
            { label: "Next page", icon: ChevronRight, to: page + 1, disabled: page >= pageCount - 1 },
          ].map(({ label, icon: Icon, to, disabled }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              disabled={disabled}
              onClick={() => onPageChange(to)}
              className="flex size-11 items-center justify-center rounded-full border border-[var(--color-line-input)] bg-canvas text-ink outline-none transition-opacity md:size-[30px] focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
            >
              <Icon className="h-4 w-4" aria-hidden />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
