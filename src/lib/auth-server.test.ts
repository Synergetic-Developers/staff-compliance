// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }));

vi.mock("@/lib/auth", () => ({ auth: { api: { getSession } } }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

import { requireSession } from "./auth-server";

function sessionFor(user: Record<string, unknown>) {
  return { user: { status: "active", mustResetPassword: false, ...user } };
}

async function denial(result: Awaited<ReturnType<typeof requireSession>>) {
  return result.error
    ? { status: result.error.status, body: await result.error.json() }
    : null;
}

describe("requireSession", () => {
  beforeEach(() => getSession.mockReset());

  it("returns 401 without a session", async () => {
    getSession.mockResolvedValue(null);
    expect((await denial(await requireSession()))?.status).toBe(401);
  });

  it("returns 403 for deactivated users", async () => {
    getSession.mockResolvedValue(
      sessionFor({ status: "deactivated", roles: ["admin"] }),
    );
    expect((await denial(await requireSession(["admin"])))?.status).toBe(403);
  });

  it("blocks users who must reset their password", async () => {
    getSession.mockResolvedValue(
      sessionFor({ mustResetPassword: true, roles: ["admin"] }),
    );
    const denied = await denial(await requireSession(["admin"]));
    expect(denied?.status).toBe(403);
    expect(denied?.body.code).toBe("PASSWORD_RESET_REQUIRED");
  });

  it("lets a pending password reset through when explicitly allowed", async () => {
    getSession.mockResolvedValue(
      sessionFor({ mustResetPassword: true, roles: ["exco"] }),
    );
    const result = await requireSession(undefined, {
      allowPasswordResetPending: true,
    });
    expect(result.error).toBeNull();
  });

  it("returns 403 when the user lacks a required role", async () => {
    getSession.mockResolvedValue(sessionFor({ roles: ["department_lead"] }));
    expect((await denial(await requireSession(["admin"])))?.status).toBe(403);
  });

  it("allows a user holding any of the required roles", async () => {
    getSession.mockResolvedValue(sessionFor({ roles: ["exco", "admin"] }));
    const result = await requireSession(["admin"]);
    expect(result.error).toBeNull();
    expect(result.session?.user.roles).toContain("admin");
  });
});
