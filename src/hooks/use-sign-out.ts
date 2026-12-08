import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { signOut } from "@/lib/auth-client";

export function useSignOut() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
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
}
