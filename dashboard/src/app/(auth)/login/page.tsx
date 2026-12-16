"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Alert, AuthField, AuthShell, Spinner } from "@/components/auth/auth-ui";
import { LoadingState } from "@/components/shared/LoadingState";
import { signIn } from "@/lib/auth-client";
import { loginSchema, type LoginInput } from "@/schemas/auth";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("from") || "/dashboard";

  const { register, handleSubmit, formState } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const login = useMutation({
    mutationFn: async (values: LoginInput) => {
      const result = await signIn.email(values);
      if (result.error) {
        throw new Error(result.error.message ?? "Incorrect email or password");
      }
      return result.data;
    },
    onSuccess: () => router.replace(redirectTo),
  });

  return (
    <AuthShell title="Welcome back" subtitle="Log in to Synergetic Compliance.">
      <form onSubmit={handleSubmit((v) => login.mutate(v))} noValidate className="flex flex-col gap-5">
        {login.error && <Alert variant="error" title={login.error.message} />}
        <AuthField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="name@organisation.co.ke"
          error={formState.errors.email?.message}
          {...register("email")}
        />
        <AuthField
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          error={formState.errors.password?.message}
          {...register("password")}
        />
        <button type="submit" className="btn-primary min-h-11" disabled={login.isPending}>
          {login.isPending ? <Spinner /> : "Log in"}
        </button>
      </form>
      <Link href="/forgot-password" className="flex min-h-11 items-center justify-center text-center text-[14px] font-medium text-brand hover:underline">
        Forgot password?
      </Link>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingState fullPage />}>
      <LoginForm />
    </Suspense>
  );
}
