"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Alert, AuthField, AuthShell, BackToLogin, Spinner } from "@/components/auth/auth-ui";
import { authClient } from "@/lib/auth-client";
import { forgotPasswordSchema, type ForgotPasswordInput } from "@/schemas/auth";

export default function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const send = useMutation({
    mutationFn: async ({ email }: ForgotPasswordInput) => {
      const result = await authClient.requestPasswordReset({
        email,
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (result.error) {
        throw new Error(result.error.message ?? "Failed to request password reset");
      }
      return email;
    },
    onSuccess: setSentTo,
  });

  if (sentTo) {
    return (
      <AuthShell
        title="Check your email"
        subtitle={`If ${sentTo} has an account, a reset link is on its way. It expires in 15 minutes.`}
      >
        <Link href="/login" className="btn-secondary min-h-11">
          Back to log in
        </Link>
        {send.error && <Alert variant="error" title={send.error.message} />}
        <p className="flex flex-wrap items-center justify-center gap-x-1 text-[14px] text-ink-muted">
          Didn’t get it?
          <button
            type="button"
            disabled={send.isPending}
            onClick={() => send.mutate({ email: sentTo })}
            className="min-h-11 cursor-pointer px-1 font-medium text-brand hover:underline disabled:opacity-60"
          >
            Resend link
          </button>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Reset your password">
      <form onSubmit={handleSubmit((v) => send.mutate(v))} noValidate className="flex flex-col gap-5">
        {send.error && <Alert variant="error" title={send.error.message} />}
        <AuthField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="name@organisation.co.ke"
          error={formState.errors.email?.message}
          {...register("email")}
        />
        <button type="submit" className="btn-primary min-h-11" disabled={send.isPending}>
          {send.isPending ? <Spinner /> : "Send reset link"}
        </button>
      </form>
      <BackToLogin />
    </AuthShell>
  );
}
