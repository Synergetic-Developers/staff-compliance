import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProtectedRoute } from "./ProtectedRoute";

const mockReplace = vi.fn();
const mockUseSession = vi.fn();
let mockPathname = "/dashboard";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
  usePathname: () => mockPathname,
}));

vi.mock("@/lib/auth-client", () => ({
  useSession: () => mockUseSession(),
}));

describe("ProtectedRoute", () => {
  beforeEach(() => {
    mockReplace.mockReset();
    mockUseSession.mockReset();
    mockPathname = "/dashboard";
  });

  it("redirects unauthenticated users to login", async () => {
    mockUseSession.mockReturnValue({ data: null, isPending: false });

    render(
      <ProtectedRoute>
        <div>Protected content</div>
      </ProtectedRoute>,
    );

    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/login?from=%2Fdashboard");
    });
  });

  it("redirects users with mustResetPassword to /force-reset-password", async () => {
    mockUseSession.mockReturnValue({
      data: {
        user: {
          id: "1",
          email: "u@test.com",
          name: "User",
          roles: ["department_lead"],
          mustResetPassword: true,
        },
      },
      isPending: false,
    });

    render(
      <ProtectedRoute>
        <div>Protected content</div>
      </ProtectedRoute>,
    );

    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/force-reset-password");
    });
  });

  it("allows rendering when allowMustResetPassword is true", () => {
    mockPathname = "/force-reset-password";
    mockUseSession.mockReturnValue({
      data: {
        user: {
          id: "1",
          email: "u@test.com",
          name: "User",
          roles: ["department_lead"],
          mustResetPassword: true,
        },
      },
      isPending: false,
    });

    render(
      <ProtectedRoute allowMustResetPassword>
        <div>Force reset form</div>
      </ProtectedRoute>,
    );

    expect(screen.getByText("Force reset form")).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("renders children while the session loads only when showWhilePending is set", () => {
    mockUseSession.mockReturnValue({ data: null, isPending: true });

    const { rerender } = render(
      <ProtectedRoute fallback={<div>Skeleton</div>}>
        <div>Page</div>
      </ProtectedRoute>,
    );
    expect(screen.getByText("Skeleton")).toBeInTheDocument();
    expect(screen.queryByText("Page")).not.toBeInTheDocument();

    rerender(
      <ProtectedRoute showWhilePending fallback={<div>Skeleton</div>}>
        <div>Page</div>
      </ProtectedRoute>,
    );
    expect(screen.getByText("Page")).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("redirects users lacking a required role to /unauthorized", async () => {
    mockUseSession.mockReturnValue({
      data: {
        user: {
          id: "1",
          email: "u@test.com",
          name: "User",
          roles: ["exco", "division_lead"],
          mustResetPassword: false,
        },
      },
      isPending: false,
    });

    render(
      <ProtectedRoute roles={["admin"]}>
        <div>Admin content</div>
      </ProtectedRoute>,
    );

    expect(screen.queryByText("Admin content")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/unauthorized");
    });
  });

  it("renders children when user carries multiple roles including an allowed role", () => {
    mockUseSession.mockReturnValue({
      data: {
        user: {
          id: "1",
          email: "a@test.com",
          name: "Admin",
          roles: ["exco", "admin"],
          mustResetPassword: false,
        },
      },
      isPending: false,
    });

    render(
      <ProtectedRoute roles={["admin"]}>
        <div>Admin content</div>
      </ProtectedRoute>,
    );

    expect(screen.getByText("Admin content")).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
