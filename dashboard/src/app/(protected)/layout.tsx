import type { ReactNode } from "react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { RealtimeSync } from "@/components/layout/RealtimeSync";
import { PageSkeleton } from "@/components/shared/PageSkeleton";

export default function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  // The navbar sits outside the guard so it is on screen while the session loads, with a skeleton below it.
  return (
    <AppLayout>
      <ProtectedRoute showWhilePending fallback={<PageSkeleton label="Loading" heights={[360, 320]} />}>
        <RealtimeSync />
        {children}
      </ProtectedRoute>
    </AppLayout>
  );
}
