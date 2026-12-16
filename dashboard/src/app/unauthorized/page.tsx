import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <EmptyState
        icon={ShieldAlert}
        title="Access denied"
        description="You do not have permission to view this page."
        action={
          <Button asChild>
            <Link href="/dashboard">Return to dashboard</Link>
          </Button>
        }
      />
    </div>
  );
}
