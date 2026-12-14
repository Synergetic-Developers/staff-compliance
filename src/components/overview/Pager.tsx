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
}

/** Table footer: "Rows per page 8 ⇅" on the left, "Page 1 of 2 ‹ ›" on the right (Figma). */
export function Pager({ pageSize, onPageSizeChange, page, pageCount, onPageChange }: PagerProps) {
  return (
    <div className="flex items-center justify-between border-t border-line px-5 py-[13px]">
      <PillSelect
        label="Rows per page"
        value={String(pageSize)}
        options={PAGE_SIZES}
        align="start"
        onChange={(v) => onPageSizeChange(Number(v))}
      />
      <div className="flex items-center gap-2.5">
        <p className="text-[13px] font-medium text-ink">
          Page {page + 1} of {pageCount}
        </p>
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
            className="flex h-[30px] w-[30px] items-center justify-center rounded-full border border-[var(--color-line-input)] bg-canvas text-ink outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
          >
            <Icon className="h-4 w-4" aria-hidden />
          </button>
        ))}
      </div>
    </div>
  );
}
