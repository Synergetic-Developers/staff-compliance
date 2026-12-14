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
  /** Shown while the session loads or a redirect is under way. Defaults to the full-page spinner. */
  fallback?: ReactNode;
  /**
   * Render children while the session is still loading, so their own data requests and skeletons start at once
   * instead of after the session round trip. Safe because every API route enforces auth itself; once the session
   * resolves, a signed-out or unauthorised user is still redirected.
   */
  showWhilePending?: boolean;
}

export function ProtectedRoute({
  children,
  fallback,
  roles,
  redirectTo = "/login",
  allowMustResetPassword = false,
  showWhilePending = false,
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

  if (isPending && showWhilePending) return <>{children}</>;

  if (isPending || !session || needsForceReset || !isAuthorized) {
    return <>{fallback ?? <LoadingState fullPage />}</>;
  }

  return <>{children}</>;
}
