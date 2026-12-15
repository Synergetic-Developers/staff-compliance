import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth, type Session } from "@/lib/auth";
import { hasAnyRole, type AppRole } from "@/lib/roles";

export async function getServerSession(): Promise<Session | null> {
  return auth.api.getSession({
    headers: await headers(),
  });
}

type SessionGuardResult =
  | { session: Session; error: null }
  | { session: null; error: NextResponse };

export async function requireSession(
  allowedRoles?: readonly AppRole[],
  { allowPasswordResetPending = false } = {},
): Promise<SessionGuardResult> {
  const session = await getServerSession();
  if (!session) {
    return {
      session: null,
      error: NextResponse.json({ message: "Unauthorized" }, { status: 401 }),
    };
  }

  if (session.user.status === "deactivated") {
    return {
      session: null,
      error: NextResponse.json(
        { message: "This account is deactivated." },
        { status: 403 },
      ),
    };
  }

  // The UI redirects to /force-reset-password, but the API must refuse too.
  if (session.user.mustResetPassword && !allowPasswordResetPending) {
    return {
      session: null,
      error: NextResponse.json(
        { message: "Password reset required.", code: "PASSWORD_RESET_REQUIRED" },
        { status: 403 },
      ),
    };
  }

  if (allowedRoles) {
    const heldRoles = session.user.roles ?? session.user.role;
    if (!hasAnyRole(heldRoles, allowedRoles)) {
      return {
        session: null,
        error: NextResponse.json({ message: "Forbidden" }, { status: 403 }),
      };
    }
  }

  return { session, error: null };
}
