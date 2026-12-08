"use client";

import { Calendar, ChevronDown } from "@/components/icons/figma";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatWeek } from "@/lib/overview";

interface WeekPickerProps {
  value: string;
  weeks: string[];
  onChange: (week: string) => void;
}

export function WeekPicker({ value, weeks, onChange }: WeekPickerProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-full bg-field px-3.5 py-[9px] text-[13px] font-medium leading-[normal] text-ink outline-none transition-colors hover:bg-chip focus-visible:ring-2 focus-visible:ring-ring">
        <Calendar />
        {formatWeek(value)}
        <ChevronDown />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-[60vh] overflow-y-auto">
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {weeks.map((week) => (
            <DropdownMenuRadioItem key={week} value={week}>
              {formatWeek(week)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
