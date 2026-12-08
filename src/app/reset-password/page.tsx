"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Alert, AuthField, AuthShell, BackToLogin, Spinner } from "@/components/auth/auth-ui";
import { LoadingState } from "@/components/shared/LoadingState";
import { authClient } from "@/lib/auth-client";
import { resetPasswordSchema, type ResetPasswordInput } from "@/schemas/auth";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [done, setDone] = useState(false);
  const [tokenRejected, setTokenRejected] = useState(false);

  const { register, handleSubmit, formState } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const reset = useMutation({
    mutationFn: async ({ newPassword }: ResetPasswordInput) => {
      const result = await authClient.resetPassword({ newPassword, token: token ?? "" });
      if (result.error) {
        if (result.error.code === "INVALID_TOKEN") setTokenRejected(true);
        throw new Error(result.error.message ?? "Failed to reset password");
      }
    },
    onSuccess: () => setDone(true),
  });

  if (done) {
    return (
      <AuthShell title="Password updated" subtitle="You can now log in with your new password.">
        <Link href="/login" className="btn-primary">
          Go to log in
        </Link>
      </AuthShell>
    );
  }

  if (!token || searchParams.get("error") || tokenRejected) {
    return (
      <AuthShell
        title="This link has expired"
        subtitle="Reset links work once and expire after 15 minutes. Request a new one to continue."
      >
        <Link href="/forgot-password" className="btn-primary">
          Request a new link
        </Link>
        <BackToLogin />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Set a new password" subtitle="Choose one you have not used here before.">
      <form onSubmit={handleSubmit((v) => reset.mutate(v))} noValidate className="flex flex-col gap-5">
        {reset.error && <Alert variant="error" title={reset.error.message} />}
        <AuthField
          label="New password"
          type="password"
          autoComplete="new-password"
          placeholder="Enter a new password"
          helper="Use at least 8 characters."
          error={formState.errors.newPassword?.message}
          {...register("newPassword")}
        />
        <AuthField
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          placeholder="Re-enter the new password"
          error={formState.errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
        <button type="submit" className="btn-primary" disabled={reset.isPending}>
          {reset.isPending ? <Spinner /> : "Update password"}
        </button>
      </form>
      <BackToLogin />
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<LoadingState fullPage />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
