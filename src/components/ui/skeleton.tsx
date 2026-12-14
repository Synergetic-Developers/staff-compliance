import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** Loading placeholder, as in the Risk frontend: a pulsing field-coloured block. */
export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("animate-pulse rounded-md bg-field", className)} {...props} />;
}
