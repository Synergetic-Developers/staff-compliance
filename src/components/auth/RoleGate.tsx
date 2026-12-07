"use client";

import type { ReactNode } from "react";
import { useSession } from "@/lib/auth-client";
import { hasAnyRole } from "@/lib/roles";

interface RoleGateProps {
  roles: string[];
  children: ReactNode;
  fallback?: ReactNode;
}

export function RoleGate({ roles, children, fallback = null }: RoleGateProps) {
  const { data: session } = useSession();
  const heldRoles = session?.user.roles ?? session?.user.role;
  return hasAnyRole(heldRoles, roles) ? <>{children}</> : <>{fallback}</>;
}
