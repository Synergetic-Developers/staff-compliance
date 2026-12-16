import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoadingStateProps {
  fullPage?: boolean;
  label?: string;
  className?: string;
}

export function LoadingState({
  fullPage = false,
  label = "Loading...",
  className,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-3 text-ink-muted",
        fullPage ? "min-h-[100dvh]" : "py-12",
        className,
      )}
    >
      <LoaderCircle className="size-[22px] animate-spin motion-reduce:animate-none" aria-hidden />
      <p className="text-[14px] leading-normal">{label}</p>
    </div>
  );
}
