"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, ChevronRight, ChevronsUpDown, Search } from "lucide-react";
import { SHEET } from "@/components/ui/sheet";
import { useOutsideClick } from "@/hooks/use-outside-click";
import { cn } from "@/lib/utils";

export interface CrumbOption {
  id: string;
  name: string;
}

export interface CrumbSwitch {
  items: CrumbOption[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export interface Crumb {
  label: string;
  href?: string; // omit for the current page
  /** Sibling pages, listed under an up/down icon beside the crumb; for the current page only. */
  switcher?: CrumbSwitch;
}

interface BreadcrumbProps {
  items: Crumb[];
  /** "brand": coloured links (Risk register style). "plain": grey links, dark current page (Projects detail Figma). */
  tone?: "brand" | "plain";
}

/** The options on their own: a search box (for longer lists) over the options, with a check on the active one. */
function OptionList({ items, selectedId, onSelect }: CrumbSwitch) {
  const [query, setQuery] = useState("");
  // Short lists are quicker to scan than to search.
  const searchable = items.length > 5;
  const shown = items.filter((i) => i.name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <>
      {searchable && (
        <label className="mb-1 flex items-center gap-2 rounded-xl bg-field px-3 py-1.5 max-lg:min-h-11">
          <Search className="size-3.5 shrink-0 text-ink-muted" aria-hidden />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            aria-label="Search options"
            className="w-full min-w-28 bg-transparent text-[13px] outline-none placeholder:text-placeholder"
          />
        </label>
      )}
      <ul role="listbox" className="max-h-60 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {shown.length === 0 && <li className="px-3 py-1.5 text-[13px] text-ink-muted">No matches</li>}
        {shown.map((item) => (
          <li
            key={item.id}
            role="option"
            aria-selected={item.id === selectedId}
            onClick={() => onSelect(item.id)}
            className={cn(
              "flex cursor-pointer items-center gap-3 whitespace-nowrap rounded-xl px-3 py-1.5 text-[14px] hover:bg-field max-lg:min-h-11",
              item.id === selectedId && "bg-field font-medium",
            )}
          >
            {item.name}
            {item.id === selectedId && <Check className="ml-auto size-4 shrink-0 text-brand" />}
          </li>
        ))}
      </ul>
    </>
  );
}

/** The last crumb as a quick switcher: a bare up/down icon that opens the list of siblings, with nothing around it. */
function CrumbSwitcher({ items, selectedId, onSelect }: CrumbSwitch) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useOutsideClick(ref, () => setOpen(false));
  return (
    <span ref={ref} className="relative flex" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <button
        type="button"
        aria-label="Switch"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="relative flex size-5 cursor-pointer items-center justify-center rounded text-ink-muted before:absolute before:-inset-3 before:content-[''] hover:text-ink lg:before:hidden"
      >
        <ChevronsUpDown className="size-3.5" aria-hidden />
      </button>
      {open && (
        <div
          className={cn(
            SHEET,
            "absolute left-0 top-full z-30 mt-2 w-[240px] rounded-2xl border border-line bg-surface p-1.5 shadow-[0_4px_16px_rgba(0,0,0,0.08)]",
          )}
        >
          <OptionList
            items={items}
            selectedId={selectedId}
            onSelect={(id) => {
              setOpen(false);
              onSelect(id);
            }}
          />
        </div>
      )}
    </span>
  );
}

/** Same crumb trail as the Risk register: brand-coloured links, a small chevron between, the current page muted. */
export function Breadcrumb({ items, tone = "brand" }: BreadcrumbProps) {
  const plain = tone === "plain";
  const router = useRouter();
  const parent = items.findLast((crumb) => crumb.href)?.href;
  // shortcut: history.length also counts other sites, so a tab opened straight on a page may still try to go "back" out of the app; upgrade to the Navigation API's canGoBack once Safari ships it
  const back = () => (window.history.length > 1 ? router.back() : parent && router.push(parent));
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn("flex flex-wrap items-center pb-3 leading-normal", plain ? "gap-2 text-[14px]" : "gap-1.5 text-[14px]")}
    >
      <button
        type="button"
        onClick={back}
        aria-label="Back to the previous page"
        title="Back"
        className="relative mr-1 flex size-6 cursor-pointer items-center justify-center rounded-full text-ink-muted before:absolute before:-inset-2.5 before:content-[''] hover:bg-field hover:text-ink lg:before:hidden"
      >
        <ArrowLeft className="size-4" aria-hidden />
      </button>
      {items.map((crumb, i) => (
        <span key={crumb.label} className="contents">
          {i > 0 && <ChevronRight className="size-3 text-ink-muted" aria-hidden />}
          {crumb.href ? (
            <Link href={crumb.href} className={cn("relative before:absolute before:-inset-x-1 before:-inset-y-3 before:content-[''] hover:underline lg:before:hidden", plain ? "text-ink-muted" : "text-brand")}>
              {crumb.label}
            </Link>
          ) : (
            <span aria-current="page" className={plain ? "font-medium text-ink" : "text-ink-muted"}>
              {crumb.label}
            </span>
          )}
          {crumb.switcher && <CrumbSwitcher {...crumb.switcher} />}
        </span>
      ))}
    </nav>
  );
}
