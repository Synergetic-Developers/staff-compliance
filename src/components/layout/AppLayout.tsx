"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LogOut, Moon, ShieldCheck, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { RoleGate } from "@/components/auth/RoleGate";
import { Button } from "@/components/ui/button";
import { signOut, useSession } from "@/lib/auth-client";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { data: session } = useSession();
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();
  const router = useRouter();

  const { mutate: handleSignOut, isPending } = useMutation({
    mutationFn: async () => {
      const result = await signOut();
      if (result.error) {
        throw new Error(result.error.message ?? "Failed to sign out");
      }
    },
    onSuccess: () => {
      queryClient.clear();
      toast.success("Signed out");
      router.replace("/login");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to sign out");
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-6">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 font-semibold text-foreground"
            >
              <ShieldCheck className="h-5 w-5 text-primary" />
              <span>Staff Compliance</span>
            </Link>

            <nav className="hidden items-center gap-4 text-sm md:flex">
              <Link
                href="/dashboard"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                Dashboard
              </Link>
              <RoleGate roles={["admin"]}>
                <Link
                  href="/admin/users"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Users &amp; Org
                </Link>
              </RoleGate>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {session?.user && (
              <span className="hidden text-sm text-muted-foreground md:inline">
                {session.user.name} ({session.user.email})
              </span>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Toggle theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => handleSignOut()}
            >
              <LogOut className="h-4 w-4" />
              <span>Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-8">{children}</main>
    </div>
  );
}
