"use client";

import { Download } from "lucide-react";
import { toast } from "sonner";
import { downloadCsv, toCsv, type CsvCell } from "@/lib/csv";

interface DownloadButtonProps {
  /** File name without the date or extension, e.g. "staff". */
  filename: string;
  /** How many rows match the table's filters (all pages, not just the one on show). */
  count: number;
  /** The matching rows as table cells; only called when the button is pressed. */
  build: () => { header: string[]; rows: CsvCell[][] };
}

/** Labelled pill for a table toolbar, its icon nested in a circle: downloads every row that matches the filters as a CSV. */
export function DownloadButton({ filename, count, build }: DownloadButtonProps) {
  const label = `Download selection (${count} ${count === 1 ? "row" : "rows"})`;
  const download = () => {
    const { header, rows } = build();
    downloadCsv(`${filename}-${new Date().toLocaleDateString("en-CA")}.csv`, toCsv(header, rows));
    toast.success(`Downloaded ${rows.length} ${rows.length === 1 ? "row" : "rows"}`);
  };
  return (
    <button
      type="button"
      onClick={download}
      disabled={count === 0}
      aria-label={label}
      title={label}
      className="group flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-field pl-3.5 pr-1 text-[14px] lg:h-[30px] font-medium text-ink outline-none transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-line focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
    >
      Download
      <span className="flex size-9 items-center justify-center rounded-full bg-surface lg:size-[22px] transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105">
        <Download
          strokeWidth={1.5}
          aria-hidden
          className="size-4 transition-transform lg:size-3.5 duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-y-px"
        />
      </span>
    </button>
  );
}
