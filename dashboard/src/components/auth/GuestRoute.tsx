"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LoadingState } from "@/components/shared/LoadingState";
import { useSession } from "@/lib/auth-client";

interface GuestRouteProps {
  children: ReactNode;
  redirectTo?: string;
}

export function GuestRoute({
  children,
  redirectTo = "/dashboard",
}: GuestRouteProps) {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!isPending && session) {
      router.replace(redirectTo);
    }
  }, [isPending, redirectTo, router, session]);

  if (isPending || session) {
    return <LoadingState fullPage />;
  }

  return <>{children}</>;
}
