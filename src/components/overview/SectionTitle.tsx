import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionTitleProps {
  icon: (props: { className?: string }) => ReactNode;
  children: ReactNode;
  className?: string;
}

/** Small grey icon chip + 14px label that heads each section on the overview pages. */
export function SectionTitle({ icon: Icon, children, className }: SectionTitleProps) {
  return (
    <h2 className={cn("flex items-center gap-2.5 text-sm font-medium leading-[normal] text-ink", className)}>
      <span className="flex size-6 items-center justify-center rounded-md bg-chip">
        <Icon />
      </span>
      {children}
    </h2>
  );
}
