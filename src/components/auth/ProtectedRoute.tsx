"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LoadingState } from "@/components/shared/LoadingState";
import { useSession } from "@/lib/auth-client";
import { hasAnyRole } from "@/lib/roles";

interface ProtectedRouteProps {
  children: ReactNode;
  roles?: string[];
  redirectTo?: string;
  allowMustResetPassword?: boolean;
}

export function ProtectedRoute({
  children,
  roles,
  redirectTo = "/login",
  allowMustResetPassword = false,
}: ProtectedRouteProps) {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  const heldRoles = session?.user.roles ?? session?.user.role;
  const isAuthorized = !roles || hasAnyRole(heldRoles, roles);
  const mustResetPassword = Boolean(session?.user.mustResetPassword);
  const needsForceReset =
    !allowMustResetPassword &&
    mustResetPassword &&
    pathname !== "/force-reset-password";

  useEffect(() => {
    if (isPending) return;

    if (!session) {
      const target = pathname
        ? `${redirectTo}?from=${encodeURIComponent(pathname)}`
        : redirectTo;
      router.replace(target);
      return;
    }

    if (needsForceReset) {
      router.replace("/force-reset-password");
      return;
    }

    if (!isAuthorized) {
      router.replace("/unauthorized");
    }
  }, [
    isAuthorized,
    isPending,
    needsForceReset,
    pathname,
    redirectTo,
    router,
    session,
  ]);

  if (isPending || !session || needsForceReset || !isAuthorized) {
    return <LoadingState fullPage />;
  }

  return <>{children}</>;
}
