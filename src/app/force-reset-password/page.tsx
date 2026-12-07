"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Lock } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { forceResetPassword } from "@/api/auth";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { FormField } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import {
  forceResetPasswordSchema,
  type ForceResetPasswordInput,
} from "@/schemas/auth";

function ForceResetPasswordForm() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const form = useForm<ForceResetPasswordInput>({
    resolver: zodResolver(forceResetPasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const { mutate: submitForceReset, isPending } = useMutation({
    mutationFn: forceResetPassword,
    onSuccess: async () => {
      await authClient.getSession({
        query: { disableCookieCache: true },
      });
      await queryClient.invalidateQueries();
      toast.success("Password updated");
      router.replace("/dashboard");
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Failed to update password",
      );
    },
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Password change required</CardTitle>
          <CardDescription>
            You must choose a new personal password before accessing your
            account.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form
            onSubmit={form.handleSubmit((values) => submitForceReset(values))}
            className="space-y-4"
            noValidate
          >
            <FormField
              label="Current password"
              htmlFor="currentPassword"
              error={form.formState.errors.currentPassword?.message}
            >
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pl-10"
                  {...form.register("currentPassword")}
                />
              </div>
            </FormField>

            <FormField
              label="New password"
              htmlFor="newPassword"
              error={form.formState.errors.newPassword?.message}
            >
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="newPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className="pl-10"
                  {...form.register("newPassword")}
                />
              </div>
            </FormField>

            <FormField
              label="Confirm new password"
              htmlFor="confirmPassword"
              error={form.formState.errors.confirmPassword?.message}
            >
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className="pl-10"
                  {...form.register("confirmPassword")}
                />
              </div>
            </FormField>

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Updating password...</span>
                </>
              ) : (
                "Update password"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ForceResetPasswordPage() {
  return (
    <ProtectedRoute allowMustResetPassword>
      <ForceResetPasswordForm />
    </ProtectedRoute>
  );
}
