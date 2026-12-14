"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { TooltipProvider } from "@radix-ui/react-tooltip";
import { Ban, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { ErrorBoundary } from "react-error-boundary";
import { Toaster } from "sonner";
import { ApiError } from "@/api/client";
import { ThemeProvider } from "@/components/theme-provider";

interface ProvidersProps {
  children: ReactNode;
}

function ErrorFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center p-8 text-center">
      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Something went wrong</h2>
        <p className="text-sm text-muted-foreground">
          Please refresh the page and try again.
        </p>
      </div>
    </div>
  );
}

export function Providers({ children }: ProvidersProps) {
  const router = useRouter();

  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError: (err) => {
            if (err instanceof ApiError && err.status === 401) {
              router.replace("/login");
            }
          },
        }),
        mutationCache: new MutationCache({
          onError: (err) => {
            if (err instanceof ApiError && err.status === 401) {
              router.replace("/login");
            }
          },
        }),
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: (count, err) =>
              !(err instanceof ApiError && err.status < 500) && count < 2,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          {/* Toasts as in the Risk frontend: a tinted bar with an icon and a close button, top right, below the 56px navbar. */}
          <Toaster
            position="top-right"
            offset={{ top: 72, right: 24 }}
            mobileOffset={{ top: 72, right: 16, left: 16 }}
            closeButton
            icons={{
              success: <CircleCheck className="size-[22px]" />,
              error: <Ban className="size-[22px]" />,
              info: <Info className="size-[22px]" />,
              warning: <TriangleAlert className="size-[22px]" />,
            }}
            toastOptions={{
              unstyled: true,
              classNames: {
                toast:
                  "flex w-full items-center gap-3 rounded-lg px-[18px] py-4 text-[14px] leading-normal shadow-[0_10px_28px_rgba(17,17,17,0.08)] sm:w-[460px]",
                success: "bg-success-bg text-success-fg",
                error: "bg-danger-bg text-danger-fg",
                info: "bg-info-bg text-info-fg",
                warning: "bg-warning-bg text-warning-fg",
                icon: "flex shrink-0 items-center justify-center",
                content: "flex-1",
                title: "font-medium text-ink",
                description: "text-ink-muted",
                closeButton:
                  "order-last flex size-[18px] shrink-0 cursor-pointer items-center justify-center text-ink-muted hover:text-ink",
                actionButton: "cursor-pointer font-medium text-brand underline",
              },
            }}
          />
          <ErrorBoundary fallback={<ErrorFallback />}>
            {children}
          </ErrorBoundary>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
