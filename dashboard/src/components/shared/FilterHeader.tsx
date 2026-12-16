"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Search } from "lucide-react";
import { ChevronsUpDownSm } from "@/components/icons/figma";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface FilterHeaderProps {
  label: string;
  /** "divisions": the "All divisions" item. */
  plural: string;
  /** [id, name] pairs. */
  options: readonly (readonly [string, string])[];
  /** "all", or an option id. */
  value: string;
  onChange: (value: string) => void;
  /** Adds A to Z / Z to A to the menu and a sort icon (and aria-sort) to the header. Omit for filter only. */
  sort?: { icon: ReactNode; dir: 1 | -1 | null; onSort: (dir: 1 | -1) => void };
  className?: string;
}

/** A table header whose menu filters the rows to one option, with a search box to find it, and optionally sorts. */
export function FilterHeader({ label, plural, options, value, onChange, sort, className }: FilterHeaderProps) {
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  // The menu focuses itself as it opens; take the focus back so typing searches straight away.
  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => input.current?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [open]);
  // Short lists are quicker to scan than to search.
  const searchable = options.length > 5;
  const shown = options.filter(([, name]) => name.toLowerCase().includes(term.trim().toLowerCase()));

  // Radix moves focus to an item as the pointer crosses it; that would pull the cursor out of the search box mid-typing.
  const keepSearchFocus = (e: PointerEvent) => document.activeElement === input.current && e.preventDefault();
  const onSearchKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      list.current?.querySelector<HTMLElement>('[role="menuitemradio"]')?.focus();
    }
    // The menu would otherwise treat typed letters as "jump to the item starting with…".
    if (e.key !== "Escape") e.stopPropagation();
  };

  return (
    <th
      scope="col"
      className={className ?? "px-0 text-left text-[14px] font-medium text-white"}
      aria-sort={sort?.dir ? (sort.dir === 1 ? "ascending" : "descending") : undefined}
    >
      <DropdownMenu
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setTerm("");
        }}
      >
        <DropdownMenuTrigger className="flex items-center gap-1.5 outline-none max-lg:min-h-11 focus-visible:ring-2 focus-visible:ring-ring">
          {label}
          {sort?.icon ?? <ChevronsUpDownSm className="text-white" />}
          {value !== "all" && <span role="img" aria-label="Filtered" className="size-1.5 rounded-full bg-white" />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-60">
          {sort && (
            <>
              <DropdownMenuLabel>Sort</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => sort.onSort(1)}>A to Z</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => sort.onSort(-1)}>Z to A</DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuLabel>Filter by {label.toLowerCase()}</DropdownMenuLabel>
          {searchable && (
            // Filled field with a search icon, as in the Risk register's dropdowns.
            <label className="mb-1 flex items-center gap-2 rounded-xl bg-field px-3 py-1.5 max-lg:min-h-11">
              <Search className="size-3.5 shrink-0 text-ink-muted" aria-hidden />
              <input
                ref={input}
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                onKeyDown={onSearchKey}
                placeholder="Search"
                aria-label={`Search ${plural}`}
                className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted"
              />
            </label>
          )}
          <div ref={list} className="max-h-[40dvh] overflow-y-auto">
            <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
              {!term.trim() && (
                <DropdownMenuRadioItem
                  value="all"
                  className="hover:bg-field"
                  onPointerMove={keepSearchFocus}
                  onPointerLeave={keepSearchFocus}
                >
                  All {plural}
                </DropdownMenuRadioItem>
              )}
              {shown.map(([id, name]) => (
                <DropdownMenuRadioItem
                  key={id}
                  value={id}
                  className="hover:bg-field"
                  onPointerMove={keepSearchFocus}
                  onPointerLeave={keepSearchFocus}
                >
                  {name}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            {shown.length === 0 && <p className="px-3 py-2 text-[13px] text-ink-muted">No {plural} match</p>}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </th>
  );
}
