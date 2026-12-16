"use client";

import { ChevronsUpDown } from "@/components/icons/figma";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface PillSelectProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  align?: "start" | "end";
}

/** "Group by  None ⇅" — the Figma Select. */
export function PillSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  align = "end",
}: PillSelectProps<T>) {
  const current = options.find((o) => o.value === value)?.label ?? value;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-11 items-center gap-1.5 rounded-full px-1 text-[14px] md:h-[30px] md:pr-0 leading-[normal] outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="text-ink-muted">{label}</span>
        <span className="font-medium text-ink">{current}</span>
        <ChevronsUpDown className="text-ink" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align}>
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => onChange(v as T)}>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value}>
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
