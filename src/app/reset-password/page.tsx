"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Loader2, Lock } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormField } from "@/components/shared/FormField";
import { LoadingState } from "@/components/shared/LoadingState";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { resetPasswordSchema, type ResetPasswordInput } from "@/schemas/auth";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const tokenError = searchParams.get("error");

  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  const { mutate: submitReset, isPending } = useMutation({
    mutationFn: async (values: ResetPasswordInput) => {
      if (!token) {
        throw new Error("Missing or expired reset token.");
      }
      const result = await authClient.resetPassword({
        newPassword: values.newPassword,
        token,
      });
      if (result.error) {
        throw new Error(result.error.message ?? "Failed to reset password");
      }
      return result.data;
    },
    onSuccess: () => {
      toast.success("Password reset successfully. Please sign in.");
      router.replace("/login");
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Failed to reset password",
      );
    },
  });

  const invalidToken = !token || Boolean(tokenError);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Reset password</CardTitle>
          <CardDescription>
            Choose a new password for your Staff Compliance account.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {invalidToken ? (
            <div className="space-y-4">
              <p className="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                This password reset link is invalid or has expired.
              </p>
              <Button asChild className="w-full">
                <Link href="/forgot-password">Request a new reset link</Link>
              </Button>
            </div>
          ) : (
            <form
              onSubmit={form.handleSubmit((values) => submitReset(values))}
              className="space-y-4"
              noValidate
            >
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
                  "Reset password"
                )}
              </Button>
            </form>
          )}
        </CardContent>

        <CardFooter className="justify-center text-sm text-muted-foreground">
          <Link href="/login" className="text-primary hover:underline">
            Return to sign in
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<LoadingState fullPage />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
