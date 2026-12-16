"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { forceResetPassword } from "@/api/auth";
import { Alert, AuthField, AuthShell, Spinner } from "@/components/auth/auth-ui";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { authClient, signOut } from "@/lib/auth-client";
import {
  forceResetPasswordSchema,
  type ForceResetPasswordInput,
} from "@/schemas/auth";

function ForceResetPasswordForm() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { register, handleSubmit, formState } = useForm<ForceResetPasswordInput>({
    resolver: zodResolver(forceResetPasswordSchema),
  });

  const { mutate: submitForceReset, isPending, error } = useMutation({
    mutationFn: forceResetPassword,
    onSuccess: async () => {
      await authClient.getSession({
        query: { disableCookieCache: true },
      });
      await queryClient.invalidateQueries();
      router.replace("/dashboard");
    },
  });

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Your administrator needs you to set your own password before you continue."
    >
      <form onSubmit={handleSubmit((v) => submitForceReset(v))} noValidate className="flex flex-col gap-5">
        {error && <Alert variant="error" title={error.message} />}
        <AuthField
          label="Current password"
          type="password"
          autoComplete="current-password"
          placeholder="The password you signed in with"
          error={formState.errors.currentPassword?.message}
          {...register("currentPassword")}
        />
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
        <button type="submit" className="btn-primary min-h-11" disabled={isPending}>
          {isPending ? <Spinner /> : "Update password"}
        </button>
      </form>
      <button
        type="button"
        onClick={() => signOut().then(() => router.replace("/login"))}
        className="flex min-h-11 cursor-pointer items-center justify-center text-center text-[14px] font-medium text-brand hover:underline"
      >
        Log out
      </button>
    </AuthShell>
  );
}

export default function ForceResetPasswordPage() {
  return (
    <ProtectedRoute allowMustResetPassword>
      <ForceResetPasswordForm />
    </ProtectedRoute>
  );
}
