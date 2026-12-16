"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "@/components/icons/figma";
import { cn } from "@/lib/utils";

/** Which groups of a grouped table are folded away, and how to fold one. */
export function useCollapsedGroups() {
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const toggle = (group: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (!next.delete(group)) next.add(group);
      return next;
    });
  return { collapsed, toggle };
}

/** A group's hours total: summed floats (1165.8999…) shown to 2dp, in the row's type: value 14px medium, unit 13px muted. */
export function GroupHours({ value }: { value: number }) {
  return (
    <>
      <span>{value.toLocaleString("en-US", { maximumFractionDigits: 2 })}</span>{" "}
      <span className="text-[13px] font-normal text-body">hrs</span>
    </>
  );
}

interface GroupHeaderRowProps {
  name: string;
  /** e.g. "· 12 people". */
  count: string;
  open: boolean;
  onToggle: () => void;
  /** How many table columns the name cell spans. */
  span: number;
  /** One cell per remaining column, left to right (group totals); null leaves it empty. */
  cells: ReactNode[];
}

/** The collapsible group row of a grouped table (Figma "Group header"): chevron, name, count and group totals. */
export function GroupHeaderRow({ name, count, open, onToggle, span, cells }: GroupHeaderRowProps) {
  return (
    <tr className="h-11 border-t border-line bg-field">
      <th scope="colgroup" colSpan={span} className="pl-5 text-left font-normal">
        <button
          type="button"
          aria-expanded={open}
          onClick={onToggle}
          className="flex h-11 items-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronDown className={cn("text-ink transition-transform", !open && "-rotate-90")} />
          <span className="text-sm font-medium text-ink">{name}</span>
          <span className="text-[13px] text-ink-muted">{count}</span>
        </button>
      </th>
      {cells.map((cell, i) => (
        <td key={i} className="whitespace-nowrap text-sm font-medium text-ink">
          {cell}
        </td>
      ))}
    </tr>
  );
}
